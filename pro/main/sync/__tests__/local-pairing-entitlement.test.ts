import { describe, expect, it, vi } from 'vitest'
import type { PersonalMeshRegistrationInput } from '@offgrid/sync'
import {
  createLocalPairingEntitlement,
  type LocalPairingMembership
} from '../local-pairing-entitlement'

const registration = (syncDeviceId: string): PersonalMeshRegistrationInput => ({
  syncDeviceId,
  deviceName: syncDeviceId,
  platform: 'linux' as const
})

type Adapter = ReturnType<typeof createLocalPairingEntitlement>

function install(id: string, entitled: boolean): { adapter: Adapter; restart(): Adapter } {
  let membership: LocalPairingMembership | null = null
  const storage = {
    read: () => membership,
    write: (value: LocalPairingMembership | null) => {
      membership = value
    },
    seal: (key: string) => Buffer.from(key).toString('base64'),
    open: (key: string) => Buffer.from(key, 'base64').toString('utf8'),
    canOwn: () => entitled
  }
  return {
    adapter: createLocalPairingEntitlement(id, storage),
    restart: () => createLocalPairingEntitlement(id, storage)
  }
}

describe('local mesh invitations', () => {
  it('registers only the authenticated owner and recipient after commit', async () => {
    const owner = install('owner', true)
    const phone = install('phone', false)
    expect(() => phone.adapter.enableInvitations()).toThrow()
    owner.adapter.enableInvitations()
    const issued = await owner.adapter.prepareExport(registration('phone'))
    const accepted = await phone.adapter.prepareImport(issued.credential, registration('phone'))

    expect(owner.adapter.allowsPeer('phone')).toBe(false)
    await expect(phone.adapter.inspect()).resolves.toEqual({ status: 'unlicensed' })
    await owner.adapter.commitExport(issued.id)
    await phone.adapter.commitImport(accepted.id)
    await phone.adapter.commitImport(accepted.id)
    await owner.adapter.finalizeExport(issued.id)
    await phone.adapter.finalizeImport(accepted.id)

    await expect(phone.restart().inspect()).resolves.toEqual(await owner.restart().inspect())
    expect(owner.restart().allowsPeer('phone')).toBe(true)
    expect(owner.restart().allowsPeer('unregistered')).toBe(false)
    expect(phone.restart().allowsPeer('owner')).toBe(true)
    expect(phone.restart().allowsPeer('imposter')).toBe(false)
    await expect(phone.restart().prepareExport(registration('other'))).rejects.toThrow()
    await expect(
      phone.restart().prepareImport(issued.credential, registration('phone'))
    ).rejects.toThrow()
    const clock = vi.spyOn(Date, 'now').mockReturnValue(issued.credential.verifiedAt + 30 * 60_000)
    try {
      expect(phone.restart().allowsPeer('owner')).toBe(true)
      await expect(phone.restart().inspect()).resolves.toMatchObject({ status: 'licensed' })
    } finally {
      clock.mockRestore()
    }
    owner.restart().removeMember('phone')
    expect(owner.restart().allowsPeer('phone')).toBe(false)
  })

  it('rejects the wrong recipient, a tampered signature, and expired invitations', async () => {
    const owner = install('owner', true).adapter
    const phone = install('phone', false).adapter
    const other = install('other', false).adapter
    owner.enableInvitations()
    const { credential } = await owner.prepareExport(registration('phone'))
    await expect(other.prepareImport(credential, registration('other'))).rejects.toThrow()

    const payload = JSON.parse(Buffer.from(credential.secret, 'base64url').toString('utf8')) as {
      signature: string
    }
    payload.signature = Buffer.alloc(64, 1).toString('base64url')
    const secret = Buffer.from(JSON.stringify(payload)).toString('base64url')
    await expect(
      phone.prepareImport({ ...credential, secret }, registration('phone'))
    ).rejects.toThrow()

    const clock = vi.spyOn(Date, 'now').mockReturnValue(credential.verifiedAt + 11 * 60_000)
    try {
      await expect(phone.prepareImport(credential, registration('phone'))).rejects.toThrow()
    } finally {
      clock.mockRestore()
    }
  })

  it('rolls back across both sides and counts reserved seats against the cap', async () => {
    const owner = install('owner', true).adapter
    const phone = install('phone', false).adapter
    owner.enableInvitations()
    const issued = await owner.prepareExport(registration('phone'))
    const accepted = await phone.prepareImport(issued.credential, registration('phone'))
    await owner.commitExport(issued.id)
    await phone.commitImport(accepted.id)
    await owner.rollbackExport(issued.id)
    await phone.rollbackImport(accepted.id)
    await phone.rollbackImport(accepted.id)
    expect(owner.allowsPeer('phone')).toBe(false)
    await expect(phone.inspect()).resolves.toEqual({ status: 'unlicensed' })
    for (const id of ['one', 'two', 'three', 'four']) {
      await owner.prepareExport(registration(id))
    }
    await expect(owner.prepareExport(registration('five'))).rejects.toThrow(/remove a device/i)
  })
})
