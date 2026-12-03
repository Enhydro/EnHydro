import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { machineIdSync } from 'node-machine-id'
import { generateMnemonic, validateMnemonic, mnemonicToSeedSync } from '@scure/bip39'
import { wordlist as englishWordlist } from '@scure/bip39/wordlists/english.js'

const DEVICE_FALLBACK_FILE = '.vault-device-id'
const RECOVERY_FILE = 'vault.recovery.json'

interface RecoveryEscrowFile {
  version: 1
  salt: string
  iv: string
  tag: string
  ciphertext: string
  createdAt: number
}

function getOrCreateMachineId(userDataDir: string): string {
  try {
    const id = machineIdSync(true)
    if (id && id.trim().length > 0) return id.trim()
  } catch {
    // Fallback below (e.g. containerized Linux without dbus/machine-id)
  }
  const fallbackPath = path.join(userDataDir, DEVICE_FALLBACK_FILE)
  try {
    if (fs.existsSync(fallbackPath)) {
      const stored = fs.readFileSync(fallbackPath, 'utf8').trim()
      if (stored.length >= 16) return stored
    }
  } catch {
    // recreate
  }
  const generated = crypto.randomBytes(32).toString('hex')
  fs.mkdirSync(userDataDir, { recursive: true })
  fs.writeFileSync(fallbackPath, generated, { mode: 0o600 })
  return generated
}

/** Deterministic KeePass 2.0 XML keyfile bound to this device. */
export function buildDeviceKeyFile(userDataDir: string): Uint8Array {
  const machineId = getOrCreateMachineId(userDataDir)
  const keyBytes = crypto
    .createHash('sha256')
    .update(`offgrid-ai-vault-device-key:v1:${machineId}`)
    .digest()
  const base64 = keyBytes.toString('base64')
  const xml = `<?xml version="1.0" encoding="utf-8"?>\n<KeyFile>\n  <Meta>\n    <Version>1.00</Version>\n  </Meta>\n  <Key>\n    <Data>${base64}</Data>\n  </Key>\n</KeyFile>\n`
  return new Uint8Array(Buffer.from(xml, 'utf8'))
}

export function generateRecoveryPhrase(): string[] {
  const phrase = generateMnemonic(englishWordlist, 256)
  return phrase.trim().split(/\s+/)
}

export function normalizeRecoveryPhrase(input: string | string[]): string {
  const raw = Array.isArray(input) ? input.join(' ') : input
  return raw
    .trim()
    .toLowerCase()
    .split(/[\s,]+/)
    .filter(Boolean)
    .join(' ')
}

function deriveEscrowKey(normalizedPhrase: string, saltHex: string): Buffer {
  const seed = mnemonicToSeedSync(normalizedPhrase)
  return crypto.scryptSync(Buffer.from(seed), Buffer.from(saltHex, 'hex'), 32)
}

export function saveRecoveryEscrow(
  userDataDir: string,
  masterPassword: string,
  phraseWords: string[]
): void {
  const normalized = normalizeRecoveryPhrase(phraseWords)
  const salt = crypto.randomBytes(16).toString('hex')
  const key = deriveEscrowKey(normalized, salt)
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
  const encrypted = Buffer.concat([cipher.update(masterPassword, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()

  const payload: RecoveryEscrowFile = {
    version: 1,
    salt,
    iv: iv.toString('hex'),
    tag: tag.toString('hex'),
    ciphertext: encrypted.toString('hex'),
    createdAt: Date.now()
  }
  fs.mkdirSync(userDataDir, { recursive: true })
  fs.writeFileSync(path.join(userDataDir, RECOVERY_FILE), JSON.stringify(payload, null, 2), {
    mode: 0o600
  })
}

export function recoverMasterPassword(
  userDataDir: string,
  phraseInput: string | string[]
): { ok: true; masterPassword: string } | { ok: false; error: string } {
  const normalized = normalizeRecoveryPhrase(phraseInput)
  const words = normalized ? normalized.split(' ') : []
  if (words.length !== 24 || !validateMnemonic(normalized, englishWordlist)) {
    return { ok: false, error: 'Invalid 24-word recovery phrase.' }
  }
  const escrowPath = path.join(userDataDir, RECOVERY_FILE)
  if (!fs.existsSync(escrowPath)) {
    return { ok: false, error: 'No recovery record found for this vault.' }
  }
  try {
    const raw = JSON.parse(fs.readFileSync(escrowPath, 'utf8')) as RecoveryEscrowFile
    const key = deriveEscrowKey(normalized, raw.salt)
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(raw.iv, 'hex'))
    decipher.setAuthTag(Buffer.from(raw.tag, 'hex'))
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(raw.ciphertext, 'hex')),
      decipher.final()
    ])
    return { ok: true, masterPassword: decrypted.toString('utf8') }
  } catch {
    return { ok: false, error: 'Recovery phrase does not match this vault.' }
  }
}
