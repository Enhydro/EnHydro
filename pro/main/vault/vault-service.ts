import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { app } from 'electron'
import * as kdbxweb from 'kdbxweb'
import { argon2d, argon2id } from 'hash-wasm'
import { getDomain } from 'tldts'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { HOOKS } from '@offgrid/core/main/bootstrap/hookRegistry'
import {
  normalizeVaultKind,
  type VaultEntryDetail,
  type VaultEntryInput,
  type VaultEntryKind,
  type VaultEntryListItem,
  type VaultOperationResult,
  type VaultStatus
} from '../../shared/vault-types'
import {
  buildDeviceKeyFile,
  generateRecoveryPhrase,
  recoverMasterPassword,
  saveRecoveryEscrow
} from './vault-recovery'

const VAULT_FILENAME = 'vault.kdbx'

let argon2Configured = false

function ensureArgon2Configured(): void {
  if (argon2Configured) return
  argon2Configured = true
  kdbxweb.CryptoEngine.setArgon2Impl(
    async (
      password: ArrayBuffer,
      salt: ArrayBuffer,
      memory: number,
      iterations: number,
      length: number,
      parallelism: number,
      type: number,
      _version: number
    ) => {
      const fn = type === 0 ? argon2d : argon2id
      const hash = await fn({
        password: new Uint8Array(password),
        salt: new Uint8Array(salt),
        parallelism,
        iterations,
        memorySize: memory,
        hashLength: length,
        outputType: 'binary'
      })
      return hash.buffer.slice(hash.byteOffset, hash.byteOffset + hash.byteLength) as ArrayBuffer
    }
  )
}

function vaultFilePath(): string {
  return path.join(app.getPath('userData'), VAULT_FILENAME)
}

function fieldValue(entry: kdbxweb.KdbxEntry, key: string): string {
  const val = entry.fields.get(key)
  if (val === undefined || val === null) return ''
  if (val instanceof kdbxweb.ProtectedValue) return val.getText()
  return String(val)
}

function setPlainField(entry: kdbxweb.KdbxEntry, key: string, value: string | undefined): void {
  if (value === undefined || value === '') {
    entry.fields.delete(key)
  } else {
    entry.fields.set(key, value)
  }
}

function setSecretField(entry: kdbxweb.KdbxEntry, key: string, value: string | undefined): void {
  if (value === undefined || value === '') {
    entry.fields.delete(key)
  } else {
    entry.fields.set(key, kdbxweb.ProtectedValue.fromString(value))
  }
}

function parseUrls(entry: kdbxweb.KdbxEntry): string[] {
  const primary = fieldValue(entry, 'URL').trim()
  const extraRaw = fieldValue(entry, 'OG_URLs').trim()
  const urls: string[] = []
  if (primary) urls.push(primary)
  if (extraRaw) {
    try {
      const parsed = JSON.parse(extraRaw) as unknown
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          const s = String(item ?? '').trim()
          if (s && !urls.includes(s)) urls.push(s)
        }
      }
    } catch {
      // ignore malformed
    }
  }
  return urls
}

function entryToListItem(entry: kdbxweb.KdbxEntry, folder: string): VaultEntryListItem {
  const kind = normalizeVaultKind(fieldValue(entry, 'OG_Kind') || 'login')
  const urls = parseUrls(entry)
  const cardNumber = fieldValue(entry, 'OG_CardNumber').replace(/\s+/g, '')
  const cardLast4 = cardNumber.length >= 4 ? cardNumber.slice(-4) : undefined
  const totp = fieldValue(entry, 'OG_TOTP') || fieldValue(entry, 'otp')
  return {
    uuid: entry.uuid.id,
    kind,
    title: fieldValue(entry, 'Title'),
    username: fieldValue(entry, 'UserName'),
    url: urls[0] ?? '',
    urls,
    folder,
    favorite: fieldValue(entry, 'OG_Favorite') === '1',
    // Always blank in list projection so secrets in Notes never leak into list responses
    notes: '',
    hasTotp: Boolean(totp.trim()),
    cardLast4,
    cardBrand: fieldValue(entry, 'OG_CardBrand') || undefined,
    cardholder: fieldValue(entry, 'OG_Cardholder') || undefined,
    updatedAt: entry.times.lastModTime ? entry.times.lastModTime.getTime() : Date.now()
  }
}

function entryToDetail(entry: kdbxweb.KdbxEntry, folder: string): VaultEntryDetail {
  const base = entryToListItem(entry, folder)
  return {
    ...base,
    password: fieldValue(entry, 'Password'),
    totpSecret: fieldValue(entry, 'OG_TOTP') || fieldValue(entry, 'otp'),
    notes: fieldValue(entry, 'Notes'),
    cardholder: fieldValue(entry, 'OG_Cardholder') || undefined,
    cardBrand: fieldValue(entry, 'OG_CardBrand') || undefined,
    cardNumber: fieldValue(entry, 'OG_CardNumber') || undefined,
    cardExpiry: fieldValue(entry, 'OG_CardExpiry') || undefined,
    cardCvv: fieldValue(entry, 'OG_CardCvv') || undefined,
    apiLabel: fieldValue(entry, 'OG_ApiLabel') || undefined,
    apiToken: fieldValue(entry, 'OG_ApiToken') || undefined,
    fullName: fieldValue(entry, 'OG_FullName') || undefined,
    email: fieldValue(entry, 'OG_Email') || undefined,
    phone: fieldValue(entry, 'OG_Phone') || undefined,
    addressLine1: fieldValue(entry, 'OG_AddressLine1') || undefined,
    addressLine2: fieldValue(entry, 'OG_AddressLine2') || undefined,
    city: fieldValue(entry, 'OG_City') || undefined,
    region: fieldValue(entry, 'OG_Region') || undefined,
    postalCode: fieldValue(entry, 'OG_PostalCode') || undefined,
    country: fieldValue(entry, 'OG_Country') || undefined,
    company: fieldValue(entry, 'OG_Company') || undefined
  }
}

function decodeBase32(input: string): Buffer {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  const clean = input
    .toUpperCase()
    .replace(/^OTPAUTH:\/\/[^\s?]+\?.*SECRET=([A-Z2-7]+).*$/i, '$1')
    .replace(/[^A-Z2-7]/g, '')
  let bits = 0
  let value = 0
  const bytes: number[] = []
  for (const ch of clean) {
    const idx = alphabet.indexOf(ch)
    if (idx === -1) continue
    value = (value << 5) | idx
    bits += 5
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff)
      bits -= 8
    }
  }
  return Buffer.from(bytes)
}

export function generateTotpCode(secret: string, nowMs = Date.now()): {
  code: string
  remainingSec: number
  periodSec: number
} | null {
  const key = decodeBase32(secret)
  if (key.length === 0) return null
  const periodSec = 30
  const counter = Math.floor(nowMs / 1000 / periodSec)
  const remainingSec = periodSec - (Math.floor(nowMs / 1000) % periodSec)
  const buf = Buffer.alloc(8)
  buf.writeBigUInt64BE(BigInt(counter))
  const hmac = crypto.createHmac('sha1', key).update(buf).digest()
  const offset = (hmac[hmac.length - 1] ?? 0) & 0x0f
  const binary =
    (((hmac[offset] ?? 0) & 0x7f) << 24) |
    (((hmac[offset + 1] ?? 0) & 0xff) << 16) |
    (((hmac[offset + 2] ?? 0) & 0xff) << 8) |
    ((hmac[offset + 3] ?? 0) & 0xff)
  const code = String(binary % 1_000_000).padStart(6, '0')
  return { code, remainingSec, periodSec }
}

function originMatchesEntry(origin: string, urls: string[]): boolean {
  let originUrl: URL
  try {
    originUrl = new URL(origin)
  } catch {
    return false
  }
  const targetHost = originUrl.hostname.toLowerCase()
  const targetDomain = getDomain(targetHost) ?? targetHost
  const isLocal = targetHost === 'localhost' || targetHost === '127.0.0.1' || targetHost === '::1'

  for (const raw of urls) {
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
    let entryUrl: URL
    try {
      entryUrl = new URL(normalized)
    } catch {
      continue
    }
    const entryHost = entryUrl.hostname.toLowerCase()
    if (isLocal) {
      if (entryHost === targetHost && (!entryUrl.port || entryUrl.port === originUrl.port)) {
        return true
      }
      continue
    }
    const entryDomain = getDomain(entryHost) ?? entryHost
    if (entryDomain === targetDomain) return true
  }
  return false
}

class VaultService {
  private db: kdbxweb.Kdbx | null = null
  private currentPassword: string | null = null

  private get userData(): string {
    return app.getPath('userData')
  }

  private createCredentials(password: string): kdbxweb.Credentials {
    const keyFile = buildDeviceKeyFile(this.userData)
    return new kdbxweb.Credentials(kdbxweb.ProtectedValue.fromString(password), keyFile)
  }

  private async saveDb(): Promise<void> {
    if (!this.db) throw new Error('Vault is locked')
    const arr = await this.db.save()
    const filePath = vaultFilePath()
    fs.mkdirSync(path.dirname(filePath), { recursive: true })
    const tmpPath = `${filePath}.tmp`
    fs.writeFileSync(tmpPath, Buffer.from(arr), { mode: 0o600 })
    fs.renameSync(tmpPath, filePath)
  }

  private allEntries(): Array<{ entry: kdbxweb.KdbxEntry; folder: string; group: kdbxweb.KdbxGroup }> {
    if (!this.db) return []
    const root = this.db.getDefaultGroup()
    const result: Array<{ entry: kdbxweb.KdbxEntry; folder: string; group: kdbxweb.KdbxGroup }> = []
    const visit = (group: kdbxweb.KdbxGroup, folderName: string): void => {
      if (this.db?.meta.recycleBinUuid && group.uuid.equals(this.db.meta.recycleBinUuid)) return
      for (const entry of group.entries) {
        result.push({ entry, folder: folderName, group })
      }
      for (const child of group.groups) {
        const childName = folderName ? `${folderName}/${child.name ?? ''}` : (child.name ?? '')
        visit(child, childName)
      }
    }
    visit(root, '')
    return result
  }

  private ensureFolder(folderName: string): kdbxweb.KdbxGroup {
    if (!this.db) throw new Error('Vault is locked')
    const root = this.db.getDefaultGroup()
    const trimmed = folderName.trim()
    if (!trimmed) return root
    const existing = root.groups.find((g) => (g.name ?? '').toLowerCase() === trimmed.toLowerCase())
    if (existing) return existing
    return this.db.createGroup(root, trimmed)
  }

  status(): VaultStatus {
    const exists = fs.existsSync(vaultFilePath())
    if (!this.db) {
      return { exists, unlocked: false, entryCount: 0, folders: [] }
    }
    const entries = this.allEntries()
    const folders = Array.from(
      new Set(entries.map((item) => item.folder).filter((f) => f.length > 0))
    ).sort()
    return {
      exists,
      unlocked: true,
      entryCount: entries.length,
      folders
    }
  }

  async init(masterPassword: string): Promise<VaultOperationResult> {
    ensureArgon2Configured()
    if (!masterPassword || masterPassword.length < 1) {
      return { ok: false, error: 'Master password is required.' }
    }
    const credentials = this.createCredentials(masterPassword)
    const db = kdbxweb.Kdbx.create(credentials, 'Off Grid AI Vault')
    db.setVersion(4)
    db.setKdf(kdbxweb.Consts.KdfId.Argon2id)
    // Keep KDF fast enough for desktop/test responsiveness while remaining real Argon2id
    db.header.kdfParameters?.set(
      'M',
      kdbxweb.VarDictionary.ValueType.UInt64,
      kdbxweb.Int64.from(16 * 1024 * 1024)
    )
    db.header.kdfParameters?.set(
      'I',
      kdbxweb.VarDictionary.ValueType.UInt64,
      kdbxweb.Int64.from(2)
    )
    db.header.kdfParameters?.set('P', kdbxweb.VarDictionary.ValueType.UInt32, 1)

    this.db = db
    this.currentPassword = masterPassword
    await this.saveDb()

    const recoveryPhrase = generateRecoveryPhrase()
    saveRecoveryEscrow(this.userData, masterPassword, recoveryPhrase)
    return { ok: true, recoveryPhrase }
  }

  async unlock(masterPassword: string): Promise<VaultOperationResult> {
    ensureArgon2Configured()
    const filePath = vaultFilePath()
    if (!fs.existsSync(filePath)) {
      return { ok: false, error: 'Vault has not been created yet.' }
    }
    try {
      const data = fs.readFileSync(filePath)
      const ab = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)
      const credentials = this.createCredentials(masterPassword)
      this.db = await kdbxweb.Kdbx.load(ab, credentials)
      this.currentPassword = masterPassword
      return { ok: true }
    } catch {
      this.db = null
      this.currentPassword = null
      return { ok: false, error: 'Incorrect master password or device key.' }
    }
  }

  lock(): { ok: true } {
    this.db = null
    this.currentPassword = null
    return { ok: true }
  }

  async changePassword(
    currentPassword: string,
    newPassword: string
  ): Promise<VaultOperationResult> {
    ensureArgon2Configured()
    if (!this.db || !this.currentPassword) {
      return { ok: false, error: 'Vault is locked.' }
    }
    if (currentPassword !== this.currentPassword) {
      return { ok: false, error: 'Current password is incorrect.' }
    }
    if (!newPassword || newPassword.length < 1) {
      return { ok: false, error: 'New password is required.' }
    }
    this.db.credentials = this.createCredentials(newPassword)
    this.currentPassword = newPassword
    await this.saveDb()

    const recoveryPhrase = generateRecoveryPhrase()
    saveRecoveryEscrow(this.userData, newPassword, recoveryPhrase)
    return { ok: true, recoveryPhrase }
  }

  async recover(
    phrase: string | string[],
    newPassword: string
  ): Promise<VaultOperationResult> {
    ensureArgon2Configured()
    if (!newPassword || newPassword.length < 1) {
      return { ok: false, error: 'New password is required.' }
    }
    const recovered = recoverMasterPassword(this.userData, phrase)
    if (!recovered.ok) return recovered
    const unlockResult = await this.unlock(recovered.masterPassword)
    if (!unlockResult.ok || !this.db) {
      return { ok: false, error: 'Could not unlock vault with recovered key.' }
    }
    this.db.credentials = this.createCredentials(newPassword)
    this.currentPassword = newPassword
    await this.saveDb()

    const recoveryPhrase = generateRecoveryPhrase()
    saveRecoveryEscrow(this.userData, newPassword, recoveryPhrase)
    return { ok: true, recoveryPhrase }
  }

  listEntries(): { ok: boolean; error?: string; entries: VaultEntryListItem[] } {
    if (!this.db) {
      return { ok: false, error: 'Vault is locked.', entries: [] }
    }
    const entries = this.allEntries()
      .map(({ entry, folder }) => entryToListItem(entry, folder))
      .sort((a, b) => Number(b.favorite) - Number(a.favorite) || b.updatedAt - a.updatedAt)
    return { ok: true, entries }
  }

  getEntry(uuid: string): { ok: boolean; error?: string; entry?: VaultEntryDetail } {
    if (!this.db) {
      return { ok: false, error: 'Vault is locked.' }
    }
    const match = this.allEntries().find(({ entry }) => entry.uuid.id === uuid)
    if (!match) {
      return { ok: false, error: 'Entry not found.' }
    }
    return { ok: true, entry: entryToDetail(match.entry, match.folder) }
  }

  private applyInputToEntry(entry: kdbxweb.KdbxEntry, input: VaultEntryInput): void {
    const kind: VaultEntryKind = normalizeVaultKind(input.kind ?? input.type)
    const urls = (input.urls ?? (input.url ? [input.url] : []))
      .map((u) => u.trim())
      .filter(Boolean)

    setPlainField(entry, 'OG_Kind', kind)
    setPlainField(entry, 'Title', input.title.trim())
    setPlainField(entry, 'UserName', input.username?.trim())
    setSecretField(entry, 'Password', input.password ?? input.apiToken)
    setPlainField(entry, 'URL', urls[0])
    setPlainField(entry, 'OG_URLs', urls.length > 1 ? JSON.stringify(urls) : undefined)
    setSecretField(entry, 'OG_TOTP', input.totpSecret?.trim())
    setPlainField(entry, 'OG_Favorite', input.favorite ? '1' : undefined)
    setSecretField(entry, 'Notes', input.notes)

    // Card
    setPlainField(entry, 'OG_Cardholder', input.cardholder?.trim())
    setPlainField(entry, 'OG_CardBrand', input.cardBrand?.trim())
    setSecretField(entry, 'OG_CardNumber', input.cardNumber?.trim())
    setPlainField(entry, 'OG_CardExpiry', input.cardExpiry?.trim())
    setSecretField(entry, 'OG_CardCvv', input.cardCvv?.trim())

    // API Key
    setPlainField(entry, 'OG_ApiLabel', input.apiLabel?.trim())
    setSecretField(entry, 'OG_ApiToken', input.apiToken?.trim())

    // Address
    setPlainField(entry, 'OG_FullName', input.fullName?.trim())
    setPlainField(entry, 'OG_Email', input.email?.trim())
    setPlainField(entry, 'OG_Phone', input.phone?.trim())
    setPlainField(entry, 'OG_AddressLine1', input.addressLine1?.trim())
    setPlainField(entry, 'OG_AddressLine2', input.addressLine2?.trim())
    setPlainField(entry, 'OG_City', input.city?.trim())
    setPlainField(entry, 'OG_Region', input.region?.trim())
    setPlainField(entry, 'OG_PostalCode', input.postalCode?.trim())
    setPlainField(entry, 'OG_Country', input.country?.trim())
    setPlainField(entry, 'OG_Company', input.company?.trim())

    entry.times.update()
  }

  async addEntry(input: VaultEntryInput): Promise<VaultOperationResult> {
    if (!this.db) {
      return { ok: false, error: 'Vault is locked.' }
    }
    const group = this.ensureFolder(input.folder ?? '')
    const entry = this.db.createEntry(group)
    this.applyInputToEntry(entry, input)
    await this.saveDb()
    return { ok: true, uuid: entry.uuid.id }
  }

  async updateEntry(uuid: string, input: VaultEntryInput): Promise<VaultOperationResult> {
    if (!this.db) {
      return { ok: false, error: 'Vault is locked.' }
    }
    const found = this.allEntries().find(({ entry }) => entry.uuid.id === uuid)
    if (!found) {
      return { ok: false, error: 'Entry not found.' }
    }
    const targetGroup = this.ensureFolder(input.folder ?? '')
    if (targetGroup !== found.group) {
      this.db.move(found.entry, targetGroup)
    }
    this.applyInputToEntry(found.entry, input)
    await this.saveDb()
    return { ok: true, uuid }
  }

  async deleteEntry(uuid: string): Promise<VaultOperationResult> {
    if (!this.db) {
      return { ok: false, error: 'Vault is locked.' }
    }
    const found = this.allEntries().find(({ entry }) => entry.uuid.id === uuid)
    if (!found) {
      return { ok: false, error: 'Entry not found.' }
    }
    this.db.remove(found.entry)
    await this.saveDb()
    return { ok: true }
  }

  handleExtensionRequest(request: unknown): unknown {
    if (!request || typeof request !== 'object') {
      return { type: 'error', message: 'Invalid vault request.' }
    }
    const req = request as Record<string, unknown>
    const type = String(req.type ?? '')

    if (type === 'exportCsv') {
      return { type: 'denied', reason: 'export_in_desktop' }
    }

    if (!this.db) {
      return { type: 'denied', reason: 'locked' }
    }

    if (type === 'match') {
      const origin = typeof req.origin === 'string' ? req.origin : ''
      if (!origin) return { type: 'matches', entries: [] }
      const matches = this.allEntries()
        .map(({ entry, folder }) => entryToListItem(entry, folder))
        .filter((item) => item.kind === 'login' && originMatchesEntry(origin, item.urls))
        .map((item) => ({
          uuid: item.uuid,
          title: item.title,
          username: item.username
        }))
      return { type: 'matches', entries: matches }
    }

    if (type === 'reveal') {
      const uuid = typeof req.uuid === 'string' ? req.uuid : ''
      const origin = typeof req.origin === 'string' ? req.origin : ''
      const found = this.allEntries().find(({ entry }) => entry.uuid.id === uuid)
      if (!found) {
        return { type: 'denied', reason: 'not_found' }
      }
      const detail = entryToDetail(found.entry, found.folder)
      if (!origin || !originMatchesEntry(origin, detail.urls)) {
        return { type: 'denied', reason: 'origin_mismatch' }
      }
      const totp = detail.totpSecret ? generateTotpCode(detail.totpSecret)?.code : undefined
      return {
        type: 'credential',
        username: detail.username,
        password: detail.password,
        ...(totp ? { totp } : {})
      }
    }

    return { type: 'error', message: `Unsupported vault request type: ${type}` }
  }
}

export function registerVaultService(api: ProMainApi): void {
  const service = new VaultService()

  api.registerIpcHandler('vault:status', () => service.status())
  api.registerIpcHandler('vault:init', (_event, masterPassword: unknown) =>
    service.init(String(masterPassword ?? ''))
  )
  api.registerIpcHandler('vault:unlock', (_event, masterPassword: unknown) =>
    service.unlock(String(masterPassword ?? ''))
  )
  api.registerIpcHandler('vault:lock', () => service.lock())
  api.registerIpcHandler(
    'vault:change-password',
    (_event, currentPassword: unknown, newPassword: unknown) =>
      service.changePassword(String(currentPassword ?? ''), String(newPassword ?? ''))
  )
  api.registerIpcHandler('vault:recover', (_event, phrase: unknown, newPassword: unknown) =>
    service.recover(
      Array.isArray(phrase) ? phrase.map(String) : String(phrase ?? ''),
      String(newPassword ?? '')
    )
  )
  api.registerIpcHandler('vault:entries:list', () => service.listEntries())
  api.registerIpcHandler('vault:entries:get', (_event, uuid: unknown) =>
    service.getEntry(String(uuid ?? ''))
  )
  api.registerIpcHandler('vault:entries:add', (_event, input: unknown) =>
    service.addEntry((input ?? {}) as VaultEntryInput)
  )
  api.registerIpcHandler('vault:entries:update', (_event, uuid: unknown, input: unknown) =>
    service.updateEntry(String(uuid ?? ''), (input ?? {}) as VaultEntryInput)
  )
  api.registerIpcHandler('vault:entries:delete', (_event, uuid: unknown) =>
    service.deleteEntry(String(uuid ?? ''))
  )
  api.registerIpcHandler('vault:totp', (_event, secret: unknown) =>
    generateTotpCode(String(secret ?? ''))
  )

  api.registerHook(HOOKS.extensionVaultRequest, (request: unknown) =>
    service.handleExtensionRequest(request)
  )

  api.registerShutdownOwner('vault', () => {
    service.lock()
  })
}
