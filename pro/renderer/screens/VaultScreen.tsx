import { availableDesktopApi } from '../available-desktop-api'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  Copy,
  CreditCard,
  Eye,
  EyeSlash,
  Key,
  Lock,
  MapPin,
  Note,
  Plus,
  ShieldCheck,
  Sparkle,
  Star,
  Trash
} from '@phosphor-icons/react'
import { PageShell } from '@renderer/components/PageShell'
import { Button } from '@renderer/components/ui/button'
import type {
  VaultEntryDetail,
  VaultEntryInput,
  VaultEntryKind,
  VaultEntryListItem,
  VaultOperationResult,
  VaultStatus
} from '../../shared/vault-types'

const PASSPHRASE_WORDS = [
  'amber',
  'anchor',
  'atlas',
  'birch',
  'breeze',
  'canyon',
  'cedar',
  'cinder',
  'cobalt',
  'comet',
  'coral',
  'crest',
  'delta',
  'ember',
  'falcon',
  'fjord',
  'flint',
  'forest',
  'glacier',
  'granite',
  'harbor',
  'horizon',
  'ivory',
  'jasper',
  'juniper',
  'kestrel',
  'lagoon',
  'lantern',
  'linden',
  'lotus',
  'marble',
  'meadow',
  'mercury',
  'monarch',
  'nebula',
  'obsidian',
  'olive',
  'onyx',
  'orchid',
  'osprey',
  'pebble',
  'phoenix',
  'prism',
  'quartz',
  'raven',
  'redwood',
  'ridge',
  'river',
  'saffron',
  'sierra',
  'solstice',
  'spruce',
  'summit',
  'timber',
  'topaz',
  'valley',
  'velvet',
  'verbena',
  'willow',
  'zephyr'
]

function randomIndex(max: number): number {
  const arr = new Uint32Array(1)
  crypto.getRandomValues(arr)
  return (arr[0] ?? 0) % max
}

function generateRandomPassword(opts: {
  mode: 'random' | 'passphrase'
  length: number
  uppercase: boolean
  lowercase: boolean
  numbers: boolean
  symbols: boolean
}): string {
  if (opts.mode === 'passphrase') {
    const wordCount = Math.max(4, Math.min(10, Math.round(opts.length / 4)))
    const words: string[] = []
    for (let i = 0; i < wordCount; i++) {
      words.push(PASSPHRASE_WORDS[randomIndex(PASSPHRASE_WORDS.length)] ?? 'cedar')
    }
    return words.join('-')
  }
  const pools: string[] = []
  if (opts.uppercase) pools.push('ABCDEFGHIJKLMNOPQRSTUVWXYZ')
  if (opts.lowercase) pools.push('abcdefghijklmnopqrstuvwxyz')
  if (opts.numbers) pools.push('0123456789')
  if (opts.symbols) pools.push('!@#$%^&*()-_=+[]{}')
  if (pools.length === 0) pools.push('abcdefghijklmnopqrstuvwxyz')
  const all = pools.join('')
  const chars: string[] = []
  // Guarantee at least one from each enabled pool
  for (const pool of pools) {
    chars.push(pool[randomIndex(pool.length)] ?? 'a')
  }
  const targetLen = Math.max(8, Math.min(128, opts.length))
  while (chars.length < targetLen) {
    chars.push(all[randomIndex(all.length)] ?? 'a')
  }
  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1)
    const tmp = chars[i]!
    chars[i] = chars[j]!
    chars[j] = tmp
  }
  return chars.join('')
}

function passwordStrengthLabel(pw: string): string {
  let score = 0
  if (pw.length >= 12) score += 2
  if (pw.length >= 16) score += 2
  if (/[A-Z]/.test(pw)) score += 1
  if (/[a-z]/.test(pw)) score += 1
  if (/[0-9]/.test(pw)) score += 1
  if (/[^A-Za-z0-9]/.test(pw)) score += 1
  if (score >= 6) return 'Very strong'
  if (score >= 4) return 'Strong'
  if (score >= 2) return 'Fair'
  return 'Weak'
}

type CategoryFilter = 'all' | 'login' | 'card' | 'address' | 'note'
type ViewState =
  | { kind: 'list' }
  | { kind: 'detail'; uuid: string }
  | { kind: 'form'; editing?: VaultEntryDetail; prefillPassword?: string }
  | { kind: 'security' }
  | { kind: 'generator'; returnToForm?: boolean }

export function VaultScreen(): React.JSX.Element {
  const [status, setStatus] = useState<VaultStatus>({
    exists: false,
    unlocked: false,
    entryCount: 0,
    folders: []
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [masterPassword, setMasterPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [forgotMode, setForgotMode] = useState(false)
  const [recoveryInput, setRecoveryInput] = useState('')
  const [recoveryNewPassword, setRecoveryNewPassword] = useState('')
  const [recoveryConfirmPassword, setRecoveryConfirmPassword] = useState('')

  // Recovery phrase modal shown right after init / password change / reset
  const [pendingRecovery, setPendingRecovery] = useState<{
    heading: string
    words: string[]
  } | null>(null)
  const [recoveryAck, setRecoveryAck] = useState(false)

  // Vault contents
  const [entries, setEntries] = useState<VaultEntryListItem[]>([])
  const [search, setSearch] = useState('')
  const [folderFilter, setFolderFilter] = useState('All folders')
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [view, setView] = useState<ViewState>({ kind: 'list' })
  const [detail, setDetail] = useState<VaultEntryDetail | null>(null)
  const [revealed, setRevealed] = useState<Record<string, boolean>>({})
  const [totpState, setTotpState] = useState<{
    code: string
    remainingSec: number
    periodSec: number
  } | null>(null)

  // Security password change
  const [curPw, setCurPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmNewPw, setConfirmNewPw] = useState('')

  // Password generator state
  const [genMode, setGenMode] = useState<'random' | 'passphrase'>('random')
  const [genLength, setGenLength] = useState(20)
  const [genUpper, setGenUpper] = useState(true)
  const [genLower, setGenLower] = useState(true)
  const [genNumbers, setGenNumbers] = useState(true)
  const [genSymbols, setGenSymbols] = useState(true)
  const [generatedPw, setGeneratedPw] = useState(() =>
    generateRandomPassword({
      mode: 'random',
      length: 20,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true
    })
  )

  const refreshStatusAndEntries = useCallback(async (): Promise<void> => {
    try {
      const s = (await window.api.proInvoke?.('vault:status')) as VaultStatus | undefined
      if (s) setStatus(s)
      if (s?.unlocked) {
        const listRes = (await window.api.proInvoke?.('vault:entries:list')) as
          { ok: boolean; entries?: VaultEntryListItem[]; error?: string } | undefined
        setEntries(listRes?.ok && Array.isArray(listRes.entries) ? listRes.entries : [])
      } else {
        setEntries([])
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load vault.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshStatusAndEntries()
  }, [refreshStatusAndEntries])

  const openDetail = useCallback(async (uuid: string): Promise<void> => {
    setError(null)
    setRevealed({})
    setTotpState(null)
    const res = (await window.api.proInvoke?.('vault:entries:get', uuid)) as
      { ok: boolean; entry?: VaultEntryDetail; error?: string } | undefined
    if (res?.ok && res.entry) {
      setDetail(res.entry)
      setView({ kind: 'detail', uuid })
    } else {
      setError(res?.error ?? 'Could not open entry.')
    }
  }, [])

  // Live TOTP refresh when viewing an entry with TOTP secret
  useEffect(() => {
    if (view.kind !== 'detail' || !detail?.totpSecret) {
      setTotpState(null)
      return
    }
    let active = true
    const tick = async (): Promise<void> => {
      const res = (await window.api.proInvoke?.('vault:totp', detail.totpSecret)) as {
        code: string
        remainingSec: number
        periodSec: number
      } | null
      if (active && res) setTotpState(res)
    }
    void tick()
    const timer = setInterval(() => void tick(), 1000)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [view.kind, detail?.totpSecret])

  // Re-generate password whenever options change
  useEffect(() => {
    setGeneratedPw(
      generateRandomPassword({
        mode: genMode,
        length: genLength,
        uppercase: genUpper,
        lowercase: genLower,
        numbers: genNumbers,
        symbols: genSymbols
      })
    )
  }, [genMode, genLength, genUpper, genLower, genNumbers, genSymbols])

  const handleCreateVault = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setError(null)
    if (!masterPassword) {
      setError('Master password is required.')
      return
    }
    if (masterPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    const res = (await window.api.proInvoke?.('vault:init', masterPassword)) as
      VaultOperationResult | undefined
    if (!res?.ok) {
      setError(res?.error ?? 'Could not create vault.')
      return
    }
    setMasterPassword('')
    setConfirmPassword('')
    if (res.recoveryPhrase?.length) {
      setRecoveryAck(false)
      setPendingRecovery({
        heading: 'Save your recovery phrase',
        words: res.recoveryPhrase
      })
    }
    await refreshStatusAndEntries()
  }

  const handleUnlockVault = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setError(null)
    const res = (await window.api.proInvoke?.('vault:unlock', masterPassword)) as
      VaultOperationResult | undefined
    if (!res?.ok) {
      setError(res?.error ?? 'Incorrect master password.')
      return
    }
    setMasterPassword('')
    await refreshStatusAndEntries()
  }

  const handleRecoverVault = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setError(null)
    if (!recoveryNewPassword) {
      setError('New password is required.')
      return
    }
    if (recoveryNewPassword !== recoveryConfirmPassword) {
      setError('Passwords do not match.')
      return
    }
    const res = (await window.api.proInvoke?.(
      'vault:recover',
      recoveryInput,
      recoveryNewPassword
    )) as VaultOperationResult | undefined
    if (!res?.ok) {
      setError(res?.error ?? 'Could not recover vault.')
      return
    }
    setForgotMode(false)
    setRecoveryInput('')
    setRecoveryNewPassword('')
    setRecoveryConfirmPassword('')
    if (res.recoveryPhrase?.length) {
      setRecoveryAck(false)
      setPendingRecovery({
        heading: 'Your new recovery phrase',
        words: res.recoveryPhrase
      })
    }
    await refreshStatusAndEntries()
  }

  const handleLock = async (): Promise<void> => {
    await window.api.proInvoke?.('vault:lock')
    setDetail(null)
    setView({ kind: 'list' })
    await refreshStatusAndEntries()
  }

  const handleChangePassword = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setError(null)
    if (newPw !== confirmNewPw) {
      setError('New passwords do not match.')
      return
    }
    const res = (await window.api.proInvoke?.('vault:change-password', curPw, newPw)) as
      VaultOperationResult | undefined
    if (!res?.ok) {
      setError(res?.error ?? 'Could not change password.')
      return
    }
    setCurPw('')
    setNewPw('')
    setConfirmNewPw('')
    setView({ kind: 'list' })
    if (res.recoveryPhrase?.length) {
      setRecoveryAck(false)
      setPendingRecovery({
        heading: 'Your new recovery phrase',
        words: res.recoveryPhrase
      })
    }
  }

  const copyValue = async (text: string): Promise<void> => {
    try {
      await availableDesktopApi().writeClipboardText?.(text)
    } catch {
      await navigator.clipboard.writeText(text).catch(() => {})
    }
  }

  const counts = useMemo(() => {
    const c = { all: entries.length, login: 0, card: 0, address: 0, note: 0 }
    for (const item of entries) {
      switch (item.kind) {
        case 'login':
        case 'api_key':
          c.login += 1
          break
        case 'card':
          c.card += 1
          break
        case 'address':
          c.address += 1
          break
        case 'note':
          c.note += 1
      }
    }
    return c
  }, [entries])

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase()
    return entries.filter((item) => {
      if (category === 'login' && item.kind !== 'login' && item.kind !== 'api_key') return false
      if (category === 'card' && item.kind !== 'card') return false
      if (category === 'address' && item.kind !== 'address') return false
      if (category === 'note' && item.kind !== 'note') return false
      if (folderFilter !== 'All folders' && item.folder !== folderFilter) return false
      if (!q) return true
      return `${item.title} ${item.username} ${item.url} ${item.folder}`.toLowerCase().includes(q)
    })
  }, [entries, category, folderFilter, search])

  const enabledCharsetCount =
    Number(genUpper) + Number(genLower) + Number(genNumbers) + Number(genSymbols)

  if (loading) {
    return (
      <PageShell title="Vault" description="Passwords and secrets, encrypted on this device.">
        <p className="text-sm text-neutral-500">Loading vault…</p>
      </PageShell>
    )
  }

  // Recovery phrase gate
  if (pendingRecovery) {
    return (
      <PageShell title={pendingRecovery.heading} eyebrow="Vault recovery">
        <div className="max-w-2xl space-y-5">
          <p className="text-sm text-neutral-400">
            Write these 24 words down in order. They are the only way to recover your vault if you
            forget your master password.
          </p>
          <ol
            aria-label="Recovery phrase"
            className="grid grid-cols-2 gap-2 rounded-xl border border-neutral-800 bg-neutral-900/50 p-4 sm:grid-cols-3"
          >
            {pendingRecovery.words.map((word, idx) => (
              <li
                key={`${idx}-${word}`}
                className="flex items-center gap-2 rounded-md bg-neutral-950/70 px-2.5 py-1.5 font-mono text-xs text-neutral-200"
              >
                <span className="w-5 text-right text-neutral-500">{idx + 1}.</span>
                <span>{word}</span>
              </li>
            ))}
          </ol>
          <label className="flex items-center gap-2.5 text-sm text-neutral-300">
            <input
              type="checkbox"
              checked={recoveryAck}
              onChange={(e) => setRecoveryAck(e.target.checked)}
              className="h-4 w-4 rounded border-neutral-700"
            />
            I wrote these 24 words down and keep them somewhere safe
          </label>
          <Button
            disabled={!recoveryAck}
            onClick={() => {
              setPendingRecovery(null)
              setRecoveryAck(false)
            }}
          >
            Done
          </Button>
        </div>
      </PageShell>
    )
  }

  // Locked or not created gate
  if (!status.unlocked) {
    if (!status.exists) {
      return (
        <PageShell
          title="Create Vault"
          description="AES-256 + Argon2id encrypted KDBX4 vault bound to this device."
        >
          <form onSubmit={(e) => void handleCreateVault(e)} className="max-w-md space-y-4">
            {error ? (
              <div
                role="alert"
                className="rounded-lg border border-red-800/60 bg-red-950/30 p-3 text-xs text-red-200"
              >
                {error}
              </div>
            ) : null}
            <div className="space-y-1.5">
              <label htmlFor="vault-create-pw" className="block text-xs text-neutral-300">
                Master password
              </label>
              <input
                id="vault-create-pw"
                type="password"
                value={masterPassword}
                onChange={(e) => setMasterPassword(e.target.value)}
                className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="vault-confirm-pw" className="block text-xs text-neutral-300">
                Confirm password
              </label>
              <input
                id="vault-confirm-pw"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100"
              />
            </div>
            <Button type="submit">Create Vault</Button>
          </form>
        </PageShell>
      )
    }

    return (
      <PageShell title="Open Vault" description="Enter your master password to unlock your vault.">
        <div className="max-w-md space-y-4">
          {error ? (
            <div
              role="alert"
              className="rounded-lg border border-red-800/60 bg-red-950/30 p-3 text-xs text-red-200"
            >
              {error}
            </div>
          ) : null}

          {!forgotMode ? (
            <form onSubmit={(e) => void handleUnlockVault(e)} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="vault-unlock-pw" className="block text-xs text-neutral-300">
                  Master password
                </label>
                <input
                  id="vault-unlock-pw"
                  type="password"
                  value={masterPassword}
                  onChange={(e) => setMasterPassword(e.target.value)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100"
                />
              </div>
              <div className="flex items-center gap-3">
                <Button type="submit">Open vault</Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setError(null)
                    setForgotMode(true)
                  }}
                >
                  Forgot password?
                </Button>
              </div>
            </form>
          ) : (
            <form onSubmit={(e) => void handleRecoverVault(e)} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="vault-recovery-phrase" className="block text-xs text-neutral-300">
                  Recovery phrase
                </label>
                <textarea
                  id="vault-recovery-phrase"
                  rows={3}
                  value={recoveryInput}
                  onChange={(e) => setRecoveryInput(e.target.value)}
                  placeholder="Enter your 24 recovery words separated by spaces"
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 font-mono text-xs text-neutral-100"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="vault-recovery-new-pw" className="block text-xs text-neutral-300">
                  New password
                </label>
                <input
                  id="vault-recovery-new-pw"
                  type="password"
                  value={recoveryNewPassword}
                  onChange={(e) => setRecoveryNewPassword(e.target.value)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="vault-recovery-confirm-pw"
                  className="block text-xs text-neutral-300"
                >
                  Confirm new password
                </label>
                <input
                  id="vault-recovery-confirm-pw"
                  type="password"
                  value={recoveryConfirmPassword}
                  onChange={(e) => setRecoveryConfirmPassword(e.target.value)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100"
                />
              </div>
              <div className="flex items-center gap-3">
                <Button type="submit">Reset password and open vault</Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setError(null)
                    setForgotMode(false)
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </div>
      </PageShell>
    )
  }

  // Unlocked views
  return (
    <PageShell
      title="Vault"
      description="Passwords and secrets, encrypted on this device."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setError(null)
              setView({ kind: 'generator' })
            }}
          >
            <Sparkle className="h-4 w-4" />
            Password generator
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setError(null)
              setView({ kind: 'security' })
            }}
          >
            <ShieldCheck className="h-4 w-4" />
            Vault security
          </Button>
          <Button
            size="sm"
            title="New entry"
            onClick={() => {
              setError(null)
              setView({ kind: 'form' })
            }}
          >
            <Plus className="h-4 w-4" />
            New entry
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void handleLock()}>
            <Lock className="h-4 w-4" />
            Lock vault
          </Button>
        </div>
      }
    >
      {error ? (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-red-800/60 bg-red-950/30 p-3 text-xs text-red-200"
        >
          {error}
        </div>
      ) : null}

      {view.kind === 'security' ? (
        <section className="max-w-md space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-neutral-100">Vault security</h2>
            <Button variant="ghost" size="sm" onClick={() => setView({ kind: 'list' })}>
              <ArrowLeft className="h-4 w-4" />
              Back to items
            </Button>
          </div>
          <form onSubmit={(e) => void handleChangePassword(e)} className="space-y-3">
            <div className="space-y-1">
              <label htmlFor="vault-cur-pw" className="block text-xs text-neutral-300">
                Current password
              </label>
              <input
                id="vault-cur-pw"
                type="password"
                value={curPw}
                onChange={(e) => setCurPw(e.target.value)}
                className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="vault-new-pw" className="block text-xs text-neutral-300">
                New password
              </label>
              <input
                id="vault-new-pw"
                type="password"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="vault-confirm-new-pw" className="block text-xs text-neutral-300">
                Confirm new password
              </label>
              <input
                id="vault-confirm-new-pw"
                type="password"
                value={confirmNewPw}
                onChange={(e) => setConfirmNewPw(e.target.value)}
                className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100"
              />
            </div>
            <Button type="submit">Change password</Button>
          </form>
        </section>
      ) : view.kind === 'generator' ? (
        <section className="max-w-lg space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-neutral-100">Password generator</h2>
            <Button variant="ghost" size="sm" onClick={() => setView({ kind: 'list' })}>
              <ArrowLeft className="h-4 w-4" />
              Back to items
            </Button>
          </div>
          <div className="rounded-xl border border-neutral-800 bg-neutral-900/50 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <output
                role="status"
                aria-label="Generated password"
                className="break-all font-mono text-base text-emerald-300"
              >
                {generatedPw}
              </output>
              <Button variant="secondary" size="sm" onClick={() => void copyValue(generatedPw)}>
                <Copy className="h-4 w-4" />
                Copy
              </Button>
            </div>
            <div className="text-xs font-medium text-emerald-400">
              {passwordStrengthLabel(generatedPw)}
            </div>
          </div>

          <div role="radiogroup" aria-label="Generator mode" className="flex gap-3">
            {(['random', 'passphrase'] as const).map((m) => (
              <label key={m} className="flex items-center gap-1.5 text-sm text-neutral-300">
                <input
                  type="radio"
                  name="gen-mode"
                  checked={genMode === m}
                  onChange={() => setGenMode(m)}
                />
                {m === 'random' ? 'Random' : 'Passphrase'}
              </label>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="gen-length" className="text-xs text-neutral-300">
              Length
            </label>
            <input
              id="gen-length"
              type="number"
              aria-label="Length"
              min={8}
              max={128}
              value={genLength}
              onChange={(e) =>
                setGenLength(Math.max(8, Math.min(128, Number(e.target.value) || 20)))
              }
              className="w-20 rounded-md border border-neutral-700 bg-neutral-900 px-2 py-1 text-sm text-neutral-100"
            />
          </div>

          {genMode === 'random' ? (
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['Uppercase (A-Z)', genUpper, setGenUpper],
                  ['Lowercase (a-z)', genLower, setGenLower],
                  ['Numbers (0-9)', genNumbers, setGenNumbers],
                  ['Symbols (!@#$)', genSymbols, setGenSymbols]
                ] as const
              ).map(([label, checked, setter]) => (
                <button
                  key={label}
                  type="button"
                  role="switch"
                  aria-checked={checked}
                  disabled={checked && enabledCharsetCount <= 1}
                  onClick={() => setter(!checked)}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs transition-colors ${
                    checked
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-neutral-100'
                      : 'border-neutral-800 bg-neutral-900/40 text-neutral-500'
                  } disabled:opacity-50`}
                >
                  <span>{label}</span>
                  <span>{checked ? 'On' : 'Off'}</span>
                </button>
              ))}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() =>
                setGeneratedPw(
                  generateRandomPassword({
                    mode: genMode,
                    length: genLength,
                    uppercase: genUpper,
                    lowercase: genLower,
                    numbers: genNumbers,
                    symbols: genSymbols
                  })
                )
              }
            >
              Generate another
            </Button>
            <Button onClick={() => setView({ kind: 'form', prefillPassword: generatedPw })}>
              Save as new login
            </Button>
          </div>
        </section>
      ) : view.kind === 'form' ? (
        <VaultEntryForm
          editing={view.editing}
          prefillPassword={view.prefillPassword}
          folders={status.folders}
          onCancel={() => setView({ kind: 'list' })}
          onSaved={async (uuid) => {
            await refreshStatusAndEntries()
            if (uuid) await openDetail(uuid)
            else setView({ kind: 'list' })
          }}
        />
      ) : view.kind === 'detail' && detail ? (
        <section className="max-w-2xl space-y-4">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={() => setView({ kind: 'list' })}>
              <ArrowLeft className="h-4 w-4" />
              Back to items
            </Button>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setView({ kind: 'form', editing: detail })}
              >
                Edit
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  await window.api.proInvoke?.('vault:entries:delete', detail.uuid)
                  setDetail(null)
                  setView({ kind: 'list' })
                  await refreshStatusAndEntries()
                }}
              >
                <Trash className="h-4 w-4" />
                Delete
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-neutral-800 bg-neutral-900/40 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-neutral-100">{detail.title}</h2>
              {detail.favorite ? <Star weight="fill" className="h-4 w-4 text-amber-400" /> : null}
            </div>

            {detail.username ? (
              <SecretDetailRow
                label="Username / Email"
                value={detail.username}
                masked={false}
                onCopy={() => void copyValue(detail.username)}
              />
            ) : null}

            {detail.password ? (
              <SecretDetailRow
                label="Password"
                value={detail.password}
                masked={!revealed.password}
                maskText="••••••••••••"
                revealLabel={revealed.password ? 'Hide password' : 'Reveal password'}
                onToggleReveal={() => setRevealed((r) => ({ ...r, password: !r.password }))}
                onCopy={() => void copyValue(detail.password)}
              />
            ) : null}

            {detail.urls.length > 0 ? (
              <div role="group" aria-label="URLs" className="space-y-1">
                <div className="text-xs text-neutral-500">URLs</div>
                {detail.urls.map((u) => (
                  <div key={u} className="text-sm text-neutral-200">
                    {u}
                  </div>
                ))}
              </div>
            ) : null}

            {totpState ? (
              <div role="group" aria-label="Authenticator" className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs text-neutral-500">Authenticator code</div>
                    <output
                      role="status"
                      aria-label="Authenticator code"
                      className="font-mono text-lg tracking-widest text-emerald-300"
                    >
                      {totpState.code}
                    </output>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void copyValue(totpState.code)}
                  >
                    Copy
                  </Button>
                </div>
                <div
                  role="progressbar"
                  aria-label="Code time remaining"
                  aria-valuemin={0}
                  aria-valuemax={totpState.periodSec}
                  aria-valuenow={totpState.remainingSec}
                  className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-800"
                >
                  <div
                    className="h-full bg-emerald-500 transition-all"
                    style={{ width: `${(totpState.remainingSec / totpState.periodSec) * 100}%` }}
                  />
                </div>
              </div>
            ) : null}

            {detail.cardholder ? (
              <SecretDetailRow
                label="Cardholder"
                value={detail.cardholder}
                masked={false}
                onCopy={() => void copyValue(detail.cardholder!)}
              />
            ) : null}

            {detail.cardNumber ? (
              <SecretDetailRow
                label="Card number"
                value={detail.cardNumber}
                masked={!revealed.cardNumber}
                maskText={`•••• ${detail.cardLast4 ?? '••••'}`}
                revealLabel={revealed.cardNumber ? 'Hide number' : 'Reveal number'}
                onToggleReveal={() => setRevealed((r) => ({ ...r, cardNumber: !r.cardNumber }))}
                onCopy={() => void copyValue(detail.cardNumber!)}
              />
            ) : null}

            {detail.cardExpiry ? (
              <SecretDetailRow
                label="Expiry"
                value={detail.cardExpiry}
                masked={false}
                onCopy={() => void copyValue(detail.cardExpiry!)}
              />
            ) : null}

            {detail.cardCvv ? (
              <SecretDetailRow
                label="CVV"
                value={detail.cardCvv}
                masked={!revealed.cvv}
                maskText="•••"
                revealLabel={revealed.cvv ? 'Hide CVV' : 'Reveal CVV'}
                onToggleReveal={() => setRevealed((r) => ({ ...r, cvv: !r.cvv }))}
                onCopy={() => void copyValue(detail.cardCvv!)}
              />
            ) : null}

            {detail.apiToken ? (
              <SecretDetailRow
                label="Key / Token"
                value={detail.apiToken}
                masked={!revealed.apiToken}
                maskText="••••••••••••"
                revealLabel={revealed.apiToken ? 'Hide password' : 'Reveal password'}
                onToggleReveal={() => setRevealed((r) => ({ ...r, apiToken: !r.apiToken }))}
                onCopy={() => void copyValue(detail.apiToken!)}
              />
            ) : null}

            {detail.fullName || detail.addressLine1 ? (
              <div role="group" aria-label="Address" className="space-y-1 text-sm text-neutral-200">
                <div className="text-xs text-neutral-500">Address</div>
                {detail.fullName ? <div>{detail.fullName}</div> : null}
                {detail.company ? <div>{detail.company}</div> : null}
                {detail.addressLine1 ? <div>{detail.addressLine1}</div> : null}
                {detail.addressLine2 ? <div>{detail.addressLine2}</div> : null}
                <div>
                  {[detail.city, detail.region, detail.postalCode].filter(Boolean).join(', ')}
                </div>
                {detail.country ? <div>{detail.country}</div> : null}
                {detail.email ? <div>{detail.email}</div> : null}
                {detail.phone ? <div>{detail.phone}</div> : null}
              </div>
            ) : null}

            {detail.notes ? (
              <SecretDetailRow
                label="Notes"
                value={detail.notes}
                masked={!revealed.notes}
                maskText="••••••••••••"
                revealLabel={revealed.notes ? 'Hide notes' : 'Reveal notes'}
                onToggleReveal={() => setRevealed((r) => ({ ...r, notes: !r.notes }))}
                onCopy={() => void copyValue(detail.notes)}
              />
            ) : null}
          </div>
        </section>
      ) : (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['all', `All Items ${counts.all}`],
                ['login', `Logins ${counts.login}`],
                ['card', `Cards ${counts.card}`],
                ['address', `Addresses ${counts.address}`],
                ['note', `Notes ${counts.note}`]
              ] as const
            ).map(([cat, label]) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                  category === cat
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-neutral-800 bg-neutral-900/40 text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              aria-label="Search vault"
              placeholder="Search vault…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 min-w-[220px] rounded-lg border border-neutral-800 bg-neutral-900/60 px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500"
            />
            <select
              aria-label="Folder filter"
              value={folderFilter}
              onChange={(e) => setFolderFilter(e.target.value)}
              className="rounded-lg border border-neutral-800 bg-neutral-900/60 px-3 py-2 text-sm text-neutral-200"
            >
              <option value="All folders">All folders</option>
              {status.folders.map((folder) => (
                <option key={folder} value={folder}>
                  {folder}
                </option>
              ))}
            </select>
          </div>

          {filteredEntries.length === 0 ? (
            <div className="rounded-xl border border-neutral-800 bg-neutral-900/30 p-8 text-center text-sm text-neutral-500">
              No vault items match your filter.
            </div>
          ) : (
            <ul aria-label="Vault items" className="space-y-2">
              {filteredEntries.map((item) => (
                <li key={item.uuid}>
                  <button
                    type="button"
                    onClick={() => void openDetail(item.uuid)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-900/40 px-4 py-3 text-left transition-colors hover:border-neutral-700 hover:bg-neutral-900/70"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="text-neutral-400">
                        {item.kind === 'card' ? (
                          <CreditCard className="h-4 w-4" />
                        ) : item.kind === 'address' ? (
                          <MapPin className="h-4 w-4" />
                        ) : item.kind === 'note' ? (
                          <Note className="h-4 w-4" />
                        ) : (
                          <Key className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-neutral-100">
                          {item.title}
                        </div>
                        <div className="truncate text-xs text-neutral-500">
                          {item.kind === 'card' && item.cardLast4
                            ? `•••• ${item.cardLast4}`
                            : item.username || item.url || item.folder || item.kind}
                        </div>
                      </div>
                    </div>
                    {item.favorite ? (
                      <Star weight="fill" className="h-4 w-4 shrink-0 text-amber-400" />
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </PageShell>
  )
}

function SecretDetailRow({
  label,
  value,
  masked,
  maskText,
  revealLabel,
  onToggleReveal,
  onCopy
}: {
  label: string
  value: string
  masked: boolean
  maskText?: string
  revealLabel?: string
  onToggleReveal?: () => void
  onCopy: () => void
}): React.JSX.Element {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-800/80 bg-neutral-950/50 px-3 py-2.5"
    >
      <div className="min-w-0 flex-1">
        <div className="text-[11px] text-neutral-500">{label}</div>
        <div className="mt-0.5 break-all font-mono text-sm text-neutral-200">
          {masked ? (maskText ?? '••••••••••••') : value}
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        {onToggleReveal && revealLabel ? (
          <Button variant="ghost" size="sm" aria-label={revealLabel} onClick={onToggleReveal}>
            {masked ? <Eye className="h-4 w-4" /> : <EyeSlash className="h-4 w-4" />}
            {revealLabel}
          </Button>
        ) : null}
        <Button variant="secondary" size="sm" onClick={onCopy}>
          Copy
        </Button>
      </div>
    </div>
  )
}

function VaultEntryForm({
  editing,
  prefillPassword,
  folders,
  onCancel,
  onSaved
}: {
  editing?: VaultEntryDetail
  prefillPassword?: string
  folders: string[]
  onCancel: () => void
  onSaved: (uuid?: string) => Promise<void>
}): React.JSX.Element {
  const [kind, setKind] = useState<VaultEntryKind>(editing?.kind ?? 'login')
  const [title, setTitle] = useState(editing?.title ?? '')
  const [username, setUsername] = useState(editing?.username ?? '')
  const [password, setPassword] = useState(editing?.password ?? prefillPassword ?? '')
  const [urls, setUrls] = useState<string[]>(editing?.urls.length ? editing.urls : [''])
  const [totpSecret, setTotpSecret] = useState(editing?.totpSecret ?? '')
  const [folder, setFolder] = useState(editing?.folder ?? '')
  const [favorite, setFavorite] = useState(editing?.favorite ?? false)
  const [notes, setNotes] = useState(editing?.notes ?? '')
  // Card
  const [cardholder, setCardholder] = useState(editing?.cardholder ?? '')
  const [cardBrand, setCardBrand] = useState(editing?.cardBrand ?? '')
  const [cardNumber, setCardNumber] = useState(editing?.cardNumber ?? '')
  const [cardExpiry, setCardExpiry] = useState(editing?.cardExpiry ?? '')
  const [cardCvv, setCardCvv] = useState(editing?.cardCvv ?? '')
  // API Key
  const [apiLabel, setApiLabel] = useState(editing?.apiLabel ?? '')
  const [apiToken, setApiToken] = useState(editing?.apiToken ?? '')
  // Address
  const [fullName, setFullName] = useState(editing?.fullName ?? '')
  const [email, setEmail] = useState(editing?.email ?? '')
  const [phone, setPhone] = useState(editing?.phone ?? '')
  const [addressLine1, setAddressLine1] = useState(editing?.addressLine1 ?? '')
  const [addressLine2, setAddressLine2] = useState(editing?.addressLine2 ?? '')
  const [city, setCity] = useState(editing?.city ?? '')
  const [region, setRegion] = useState(editing?.region ?? '')
  const [postalCode, setPostalCode] = useState(editing?.postalCode ?? '')
  const [country, setCountry] = useState(editing?.country ?? '')
  const [company, setCompany] = useState(editing?.company ?? '')

  const [showInlineGen, setShowInlineGen] = useState(false)
  const [inlineGenerated, setInlineGenerated] = useState(() =>
    generateRandomPassword({
      mode: 'random',
      length: 20,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true
    })
  )
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    setError(null)
    if (!title.trim()) {
      setError('Title is required.')
      return
    }
    const payload: VaultEntryInput = {
      kind,
      type: kind,
      title: title.trim(),
      username,
      password,
      urls: urls.map((u) => u.trim()).filter(Boolean),
      totpSecret,
      folder,
      favorite,
      notes,
      cardholder,
      cardBrand,
      cardNumber,
      cardExpiry,
      cardCvv,
      apiLabel,
      apiToken,
      fullName,
      email,
      phone,
      addressLine1,
      addressLine2,
      city,
      region,
      postalCode,
      country,
      company
    }
    const res = (
      editing
        ? await window.api.proInvoke?.('vault:entries:update', editing.uuid, payload)
        : await window.api.proInvoke?.('vault:entries:add', payload)
    ) as VaultOperationResult | undefined
    if (!res?.ok) {
      setError(res?.error ?? 'Could not save entry.')
      return
    }
    await onSaved(res.uuid ?? editing?.uuid)
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-neutral-100">
          {editing ? 'Edit Entry' : 'New Entry'}
        </h2>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          <ArrowLeft className="h-4 w-4" />
          Back to items
        </Button>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-800/60 bg-red-950/30 p-3 text-xs text-red-200"
        >
          {error}
        </div>
      ) : null}

      <div role="radiogroup" aria-label="Kind" className="flex flex-wrap gap-2">
        {(
          [
            ['login', 'Login'],
            ['card', 'Card'],
            ['address', 'Address'],
            ['note', 'Note'],
            ['api_key', 'API Key']
          ] as const
        ).map(([val, label]) => (
          <label
            key={val}
            className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs ${
              kind === val
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : 'border-neutral-800 bg-neutral-900/40 text-neutral-400'
            }`}
          >
            <input
              type="radio"
              name="vault-kind"
              checked={kind === val}
              onChange={() => setKind(val)}
            />
            {label}
          </label>
        ))}
      </div>

      <Field label="Title" value={title} onChange={setTitle} />

      {kind === 'login' ? (
        <>
          <Field label="Username / Email" value={username} onChange={setUsername} />
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="vf-password" className="text-xs text-neutral-300">
                Password
              </label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setInlineGenerated(
                    generateRandomPassword({
                      mode: 'random',
                      length: 20,
                      uppercase: true,
                      lowercase: true,
                      numbers: true,
                      symbols: true
                    })
                  )
                  setShowInlineGen((v) => !v)
                }}
              >
                Generate password
              </Button>
            </div>
            <input
              id="vf-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100"
            />
            {showInlineGen ? (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-neutral-800 bg-neutral-950 p-2.5">
                <output
                  role="status"
                  aria-label="Generated password"
                  className="font-mono text-xs text-emerald-300"
                >
                  {inlineGenerated}
                </output>
                <div className="flex gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setInlineGenerated(
                        generateRandomPassword({
                          mode: 'random',
                          length: 20,
                          uppercase: true,
                          lowercase: true,
                          numbers: true,
                          symbols: true
                        })
                      )
                    }
                  >
                    Generate another
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setPassword(inlineGenerated)
                      setShowInlineGen(false)
                    }}
                  >
                    Use this password
                  </Button>
                </div>
              </div>
            ) : null}
          </div>

          <div className="space-y-2">
            {urls.map((u, idx) => (
              <Field
                key={idx}
                label={idx === 0 ? 'Primary URL' : `URL ${idx + 1}`}
                value={u}
                onChange={(val) =>
                  setUrls((prev) => prev.map((existing, i) => (i === idx ? val : existing)))
                }
              />
            ))}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setUrls((prev) => [...prev, ''])}
            >
              Add URL
            </Button>
          </div>
          <Field label="TOTP secret" value={totpSecret} onChange={setTotpSecret} />
        </>
      ) : null}

      {kind === 'card' ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Cardholder" value={cardholder} onChange={setCardholder} />
          <Field label="Brand" value={cardBrand} onChange={setCardBrand} />
          <Field label="Card number" value={cardNumber} onChange={setCardNumber} />
          <Field label="Expiry" value={cardExpiry} onChange={setCardExpiry} />
          <Field label="CVV" value={cardCvv} onChange={setCardCvv} />
        </div>
      ) : null}

      {kind === 'api_key' ? (
        <>
          <Field label="Label / Name" value={apiLabel} onChange={setApiLabel} />
          <Field label="Key / Token" value={apiToken} onChange={setApiToken} />
        </>
      ) : null}

      {kind === 'address' ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Full name" value={fullName} onChange={setFullName} />
          <Field label="Email" value={email} onChange={setEmail} />
          <Field label="Phone" value={phone} onChange={setPhone} />
          <Field label="Company" value={company} onChange={setCompany} />
          <Field label="Address line 1" value={addressLine1} onChange={setAddressLine1} />
          <Field label="Address line 2" value={addressLine2} onChange={setAddressLine2} />
          <Field label="City" value={city} onChange={setCity} />
          <Field label="Region" value={region} onChange={setRegion} />
          <Field label="Postal code" value={postalCode} onChange={setPostalCode} />
          <Field label="Country" value={country} onChange={setCountry} />
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor="vf-folder" className="block text-xs text-neutral-300">
            Folder
          </label>
          <input
            id="vf-folder"
            role="combobox"
            aria-label="Folder"
            list="vault-folders-datalist"
            value={folder}
            onChange={(e) => setFolder(e.target.value)}
            className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100"
          />
          <datalist id="vault-folders-datalist">
            {folders.map((f) => (
              <option key={f} value={f} />
            ))}
          </datalist>
        </div>
        <label className="flex items-center gap-2 self-end pb-2 text-sm text-neutral-300">
          <input
            type="checkbox"
            checked={favorite}
            onChange={(e) => setFavorite(e.target.checked)}
          />
          Favorite
        </label>
      </div>

      <div className="space-y-1">
        <label htmlFor="vf-notes" className="block text-xs text-neutral-300">
          Notes
        </label>
        <textarea
          id="vf-notes"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100"
        />
      </div>

      <div className="flex gap-2">
        <Button type="submit">Save</Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

function Field({
  label,
  value,
  onChange
}: {
  label: string
  value: string
  onChange: (value: string) => void
}): React.JSX.Element {
  const id = `vf-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs text-neutral-300">
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100"
      />
    </div>
  )
}
