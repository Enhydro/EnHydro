export type VaultEntryKind = 'login' | 'card' | 'address' | 'note' | 'api_key'

export interface VaultEntryListItem {
  uuid: string
  kind: VaultEntryKind
  title: string
  username: string
  url: string
  urls: string[]
  folder: string
  favorite: boolean
  /** Always empty string in list projection for secret protection. */
  notes: string
  hasTotp: boolean
  /** Masked card preview (e.g. "•••• 1111") for card entries. */
  cardLast4?: string
  cardBrand?: string
  cardholder?: string
  updatedAt: number
}

export interface VaultEntryDetail extends VaultEntryListItem {
  password: string
  totpSecret: string
  notes: string
  // Card fields
  cardholder?: string
  cardBrand?: string
  cardNumber?: string
  cardExpiry?: string
  cardCvv?: string
  // API Key fields
  apiLabel?: string
  apiToken?: string
  // Address fields
  fullName?: string
  email?: string
  phone?: string
  addressLine1?: string
  addressLine2?: string
  city?: string
  region?: string
  postalCode?: string
  country?: string
  company?: string
}

export interface VaultEntryInput {
  uuid?: string
  kind?: VaultEntryKind
  type?: string
  title: string
  username?: string
  password?: string
  url?: string
  urls?: string[]
  totpSecret?: string
  folder?: string
  favorite?: boolean
  notes?: string
  cardholder?: string
  cardBrand?: string
  cardNumber?: string
  cardExpiry?: string
  cardCvv?: string
  apiLabel?: string
  apiToken?: string
  fullName?: string
  email?: string
  phone?: string
  addressLine1?: string
  addressLine2?: string
  city?: string
  region?: string
  postalCode?: string
  country?: string
  company?: string
}

export interface VaultStatus {
  exists: boolean
  unlocked: boolean
  entryCount: number
  folders: string[]
}

export interface VaultOperationResult {
  ok: boolean
  error?: string
  recoveryPhrase?: string[]
  uuid?: string
}

export function normalizeVaultKind(raw?: string): VaultEntryKind {
  const k = (raw ?? 'login').toLowerCase().replace(/[\s-]+/g, '_')
  if (k === 'card' || k === 'credit_card') return 'card'
  if (k === 'address') return 'address'
  if (k === 'note' || k === 'secure_note') return 'note'
  if (k === 'api_key' || k === 'apikey' || k === 'api' || k === 'key') return 'api_key'
  return 'login'
}
