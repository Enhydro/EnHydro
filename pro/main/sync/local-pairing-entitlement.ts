import {
  createHash,
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  randomUUID,
  sign,
  verify
} from 'node:crypto'
import {
  PERSONAL_MESH_DEVICE_CAP,
  PersonalMeshEntitlementError,
  type PairingEntitlementHostAdapter
} from '@offgrid/sync'

const INVITATION_MS = 10 * 60_000
const CLOCK_SKEW_MS = 30_000

interface Owner {
  kind: 'owner'
  sealedKey: string
  members: string[]
}

interface Member {
  kind: 'member'
  invitation: string
}

type Membership = Owner | Member

interface EntitlementStorage {
  read(): Membership | null
  write(value: Membership | null): void
  seal(key: string): string
  open(sealedKey: string): string
  canOwn(): boolean
}

interface Grant {
  version: 1
  ownerId: string
  deviceId: string
  expiresAt: number
  nonce: string
}

type Transaction =
  | { kind: 'export'; deviceId: string; added: boolean }
  | { kind: 'import'; invitation: string; committed: boolean }

function createEntitlementId(publicKey: string): string {
  return `enhydro-local:${createHash('sha256').update(publicKey).digest('hex')}`
}

function signedBytes(grant: Grant): Buffer {
  return Buffer.from(
    JSON.stringify([grant.version, grant.ownerId, grant.deviceId, grant.expiresAt, grant.nonce])
  )
}

function openInvitation(
  invitation: string,
  deviceId: string
): {
  entitlementId: string
  ownerId: string
  expiresAt: number
} {
  try {
    if (invitation.length > 8192) throw new Error('Invalid invitation length')
    const decoded: unknown = JSON.parse(Buffer.from(invitation, 'base64url').toString('utf8'))
    if (!decoded || typeof decoded !== 'object') throw new Error('Invalid invitation')
    const { publicKey, grant, signature } = decoded as {
      publicKey?: unknown
      grant?: Partial<Grant>
      signature?: unknown
    }
    if (
      typeof publicKey !== 'string' ||
      typeof signature !== 'string' ||
      grant?.version !== 1 ||
      typeof grant.ownerId !== 'string' ||
      !grant.ownerId ||
      grant.ownerId === deviceId ||
      grant.deviceId !== deviceId ||
      typeof grant.expiresAt !== 'number' ||
      !Number.isSafeInteger(grant.expiresAt) ||
      typeof grant.nonce !== 'string' ||
      !grant.nonce
    )
      throw new Error('Invalid invitation')
    const key = createPublicKey(publicKey)
    if (
      key.asymmetricKeyType !== 'ed25519' ||
      !verify(
        null,
        signedBytes({
          version: 1,
          ownerId: grant.ownerId,
          deviceId,
          expiresAt: grant.expiresAt,
          nonce: grant.nonce
        }),
        key,
        Buffer.from(signature, 'base64url')
      )
    )
      throw new Error('Invalid invitation signature')
    return {
      entitlementId: createEntitlementId(publicKey),
      ownerId: grant.ownerId,
      expiresAt: grant.expiresAt
    }
  } catch {
    throw new PersonalMeshEntitlementError('registration_failed')
  }
}

/**
 * Local mesh membership for EnHydro peers. The owner key stays with its installation. An
 * invitation is delivered by Shared Sync only inside the authenticated pairing channel.
 */
export function createLocalPairingEntitlement(
  localDeviceId: string,
  storage: EntitlementStorage
): PairingEntitlementHostAdapter & {
  enableInvitations(): void
  allowsPeer(id: string): boolean
  removeMember(id: string): void
} {
  const pending = new Map<string, Transaction>()

  function ownerKey(owner: Owner): ReturnType<typeof createPrivateKey> {
    if (!storage.canOwn())
      throw new PersonalMeshEntitlementError(
        'registration_failed',
        'This installation cannot issue pairing invitations.'
      )
    const key = createPrivateKey(storage.open(owner.sealedKey))
    if (key.asymmetricKeyType !== 'ed25519') {
      throw new PersonalMeshEntitlementError('secure_storage_unavailable')
    }
    return key
  }

  function ownerState(): Owner {
    const account = storage.read()
    if (account?.kind !== 'owner') {
      throw new PersonalMeshEntitlementError(
        'registration_failed',
        'This installation cannot issue pairing invitations.'
      )
    }
    return account
  }

  return {
    enableInvitations() {
      const account = storage.read()
      if (account?.kind === 'member') {
        throw new Error('Open invitations on the EnHydro device that owns this group.')
      }
      if (account?.kind === 'owner') {
        ownerKey(account)
        return
      }
      if (!storage.canOwn())
        throw new PersonalMeshEntitlementError(
          'registration_failed',
          'This installation cannot issue pairing invitations.'
        )
      const key = String(
        generateKeyPairSync('ed25519').privateKey.export({ type: 'pkcs8', format: 'pem' })
      )
      storage.write({ kind: 'owner', sealedKey: storage.seal(key), members: [] })
    },
    allowsPeer(id) {
      const account = storage.read()
      if (!account) return false
      return account.kind === 'owner'
        ? storage.canOwn() && account.members.includes(id)
        : openInvitation(account.invitation, localDeviceId).ownerId === id
    },
    removeMember(id) {
      const account = storage.read()
      if (account?.kind === 'owner' && account.members.includes(id)) {
        storage.write({ ...account, members: account.members.filter((member) => member !== id) })
      } else if (
        account?.kind === 'member' &&
        openInvitation(account.invitation, localDeviceId).ownerId === id
      ) {
        storage.write(null)
      }
      for (const [transactionId, transaction] of pending) {
        if (transaction.kind === 'export' && transaction.deviceId === id) {
          pending.delete(transactionId)
        }
      }
    },
    async inspect() {
      const account = storage.read()
      if (!account) return { status: 'unlicensed' }
      const entitlementId =
        account.kind === 'owner'
          ? createEntitlementId(
              String(createPublicKey(ownerKey(account)).export({ type: 'spki', format: 'pem' }))
            )
          : openInvitation(account.invitation, localDeviceId).entitlementId
      return { status: 'licensed', entitlementId }
    },
    async prepareExport({ syncDeviceId }) {
      const account = ownerState()
      const reserved = [...pending.values()]
        .filter((transaction) => transaction.kind === 'export')
        .map((transaction) => transaction.deviceId)
      if (!syncDeviceId || syncDeviceId === localDeviceId || reserved.includes(syncDeviceId)) {
        throw new PersonalMeshEntitlementError('registration_failed')
      }
      const members = new Set([...account.members, ...reserved, syncDeviceId])
      if (members.size >= PERSONAL_MESH_DEVICE_CAP) {
        throw new PersonalMeshEntitlementError(
          'replacement_failed',
          'Remove a device before inviting another.'
        )
      }
      const key = ownerKey(account)
      const publicKey = String(createPublicKey(key).export({ type: 'spki', format: 'pem' }))
      const verifiedAt = Date.now()
      const grant: Grant = {
        version: 1,
        ownerId: localDeviceId,
        deviceId: syncDeviceId,
        expiresAt: verifiedAt + INVITATION_MS,
        nonce: randomUUID()
      }
      const signature = sign(null, signedBytes(grant), key).toString('base64url')
      const secret = Buffer.from(JSON.stringify({ publicKey, grant, signature })).toString(
        'base64url'
      )
      const id = randomUUID()
      pending.set(id, { kind: 'export', deviceId: syncDeviceId, added: false })
      return {
        id,
        credential: {
          version: 1,
          entitlementId: createEntitlementId(publicKey),
          secret,
          expiresAt: new Date(grant.expiresAt).toISOString(),
          maxDevices: PERSONAL_MESH_DEVICE_CAP,
          verifiedAt
        }
      }
    },
    async commitExport(id) {
      const transaction = pending.get(id)
      if (transaction?.kind !== 'export') {
        throw new PersonalMeshEntitlementError('registration_failed')
      }
      const account = ownerState()
      ownerKey(account)
      if (!account.members.includes(transaction.deviceId)) {
        if (account.members.length + 1 >= PERSONAL_MESH_DEVICE_CAP) {
          throw new PersonalMeshEntitlementError(
            'replacement_failed',
            'Remove a device before inviting another.'
          )
        }
        storage.write({ ...account, members: [...account.members, transaction.deviceId] })
        transaction.added = true
      }
    },
    async rollbackExport(id) {
      const transaction = pending.get(id)
      const account = storage.read()
      if (transaction?.kind === 'export' && transaction.added && account?.kind === 'owner') {
        storage.write({
          ...account,
          members: account.members.filter((member) => member !== transaction.deviceId)
        })
      }
      pending.delete(id)
    },
    async finalizeExport(id) {
      pending.delete(id)
    },
    async prepareImport(credential, { syncDeviceId }) {
      if (
        syncDeviceId !== localDeviceId ||
        storage.read() ||
        [...pending.values()].some((transaction) => transaction.kind === 'import')
      )
        throw new PersonalMeshEntitlementError('license_conflict')
      const grant = openInvitation(credential.secret, localDeviceId)
      const now = Date.now()
      if (
        grant.entitlementId !== credential.entitlementId ||
        credential.maxDevices !== PERSONAL_MESH_DEVICE_CAP ||
        grant.expiresAt !== Date.parse(credential.expiresAt ?? '') ||
        grant.expiresAt <= now ||
        grant.expiresAt > now + INVITATION_MS + CLOCK_SKEW_MS
      )
        throw new PersonalMeshEntitlementError('registration_failed')
      const id = randomUUID()
      pending.set(id, { kind: 'import', invitation: credential.secret, committed: false })
      return { id }
    },
    async commitImport(id) {
      const transaction = pending.get(id)
      if (transaction?.kind !== 'import') {
        throw new PersonalMeshEntitlementError('registration_failed')
      }
      const account = storage.read()
      if (
        transaction.committed &&
        account?.kind === 'member' &&
        account.invitation === transaction.invitation
      ) {
        return
      }
      if (account) throw new PersonalMeshEntitlementError('registration_failed')
      if (openInvitation(transaction.invitation, localDeviceId).expiresAt <= Date.now()) {
        throw new PersonalMeshEntitlementError('registration_failed')
      }
      storage.write({ kind: 'member', invitation: transaction.invitation })
      transaction.committed = true
    },
    async rollbackImport(id) {
      const transaction = pending.get(id)
      const account = storage.read()
      if (
        transaction?.kind === 'import' &&
        transaction.committed &&
        account?.kind === 'member' &&
        account.invitation === transaction.invitation
      )
        storage.write(null)
      pending.delete(id)
    },
    async finalizeImport(id) {
      pending.delete(id)
    }
  }
}

export type LocalPairingMembership = Membership
