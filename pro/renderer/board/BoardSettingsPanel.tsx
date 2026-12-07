import { useEffect, useState } from 'react'
import { Check, Cpu, Gauge, SlidersHorizontal, X } from '@phosphor-icons/react'
import { Segmented } from '@offgrid/operator-ui/operator/segmented'
import { Switch } from '@offgrid/operator-ui/operator/animate/switch'
import { SettingsCard } from '@renderer/components/SettingsCard'
import { Button } from '@renderer/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@renderer/components/ui/dialog'
import {
  DEFAULT_BOARD_SETTINGS,
  MAX_BOARD_OUTPUT_TOKENS,
  type BoardSettings,
  type BoardVerifyMode
} from '../../shared/board'
import { boardApi, boardErrorMessage } from './boardApi'
import { PANEL_CLASS } from './styles'

type ComputeMode = 'auto' | 'gpu' | 'cpu' | 'custom'

interface LlmComputeState {
  gpuPlacement: 'auto' | 'manual'
  gpuLayers: number
  gpuAccelerator: string | null
}

function deriveComputeMode(state: LlmComputeState): ComputeMode {
  if (state.gpuPlacement === 'auto') return 'auto'
  if (state.gpuLayers === 0) return 'cpu'
  if (state.gpuLayers >= 99) return 'gpu'
  return 'custom'
}

function NumberSliderField({
  label,
  value,
  min,
  max,
  step = 1,
  disabled = false,
  headerExtra,
  onChange,
  onCommit
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  disabled?: boolean
  headerExtra?: React.ReactNode
  onChange: (next: number) => void
  onCommit?: (next: number) => void
}): React.JSX.Element {
  const [editingText, setEditingText] = useState<string | null>(null)
  const clamp = (raw: number): number =>
    Number.isFinite(raw) ? Math.max(min, Math.min(max, Math.round(raw))) : min

  const commitText = (): void => {
    if (editingText === null) return
    const next = editingText.trim() === '' ? value : clamp(Number(editingText))
    setEditingText(null)
    onChange(next)
    onCommit?.(next)
  }

  return (
    <div className="grid gap-2 rounded-lg border border-neutral-800/80 bg-neutral-950/50 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-neutral-300">{label}</span>
          {headerExtra}
        </div>
        <div className="flex items-center rounded-md border border-transparent bg-transparent px-1.5 py-0.5 transition-colors hover:border-neutral-700/90 hover:bg-neutral-950/80 focus-within:border-emerald-500/50 focus-within:bg-neutral-950">
          <input
            type="number"
            aria-label={label}
            min={min}
            max={max}
            step={step}
            disabled={disabled}
            value={editingText ?? String(value)}
            className="w-14 cursor-text bg-transparent text-right text-xs font-medium tabular-nums text-neutral-100 [appearance:textfield] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            onFocus={(event) => {
              setEditingText(String(value))
              event.currentTarget.select()
            }}
            onChange={(event) => {
              const raw = event.target.value
              setEditingText(raw)
              const parsed = Number(raw)
              if (raw.trim() !== '' && Number.isFinite(parsed) && parsed >= min && parsed <= max) {
                onChange(Math.round(parsed))
              }
            }}
            onBlur={commitText}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                commitText()
                event.currentTarget.blur()
              }
            }}
          />
        </div>
      </div>
      <input
        type="range"
        aria-label={`${label} slider`}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        value={value}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-neutral-800 accent-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
        onChange={(event) => {
          setEditingText(null)
          onChange(clamp(Number(event.target.value)))
        }}
        onMouseUp={() => onCommit?.(value)}
        onKeyUp={() => onCommit?.(value)}
      />
    </div>
  )
}

export function BoardSettingsForm({
  onSaved
}: {
  onSaved?: () => void
}): React.JSX.Element {
  const [board, setBoard] = useState<BoardSettings>(DEFAULT_BOARD_SETTINGS)
  const [compute, setCompute] = useState<LlmComputeState>({
    gpuPlacement: 'auto',
    gpuLayers: 99,
    gpuAccelerator: null
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedNote, setSavedNote] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const desktopApi = window.api as Partial<typeof window.api>
    void Promise.all([
      boardApi.getSettings().catch(() => DEFAULT_BOARD_SETTINGS),
      desktopApi.getLlmSettings?.().catch(() => null) ?? Promise.resolve(null)
    ])
      .then(([boardSettings, llmSettings]) => {
        if (!active) return
        setBoard(boardSettings)
        if (llmSettings) {
          setCompute({
            gpuPlacement: llmSettings.gpuPlacement === 'manual' ? 'manual' : 'auto',
            gpuLayers: typeof llmSettings.gpuLayers === 'number' ? llmSettings.gpuLayers : 99,
            gpuAccelerator: llmSettings.gpuAccelerator ?? null
          })
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const applyComputeMode = async (mode: ComputeMode, layers?: number): Promise<void> => {
    setError(null)
    setSavedNote(null)
    const nextPlacement: 'auto' | 'manual' = mode === 'auto' ? 'auto' : 'manual'
    const nextLayers =
      mode === 'cpu' ? 0 : mode === 'gpu' ? 99 : (layers ?? compute.gpuLayers)
    const clampedLayers = Math.max(0, Math.min(99, Math.round(nextLayers)))
    const prevCompute = compute
    setCompute((prev) => ({
      ...prev,
      gpuPlacement: nextPlacement,
      gpuLayers: clampedLayers
    }))
    try {
      const desktopApi = window.api as Partial<typeof window.api>
      if (!desktopApi.setLlmSettings) {
        throw new Error('Local runtime settings are unavailable.')
      }
      await desktopApi.setLlmSettings({
        gpuPlacement: nextPlacement,
        ...(nextPlacement === 'manual' ? { gpuLayers: clampedLayers } : {})
      })
      window.dispatchEvent(new Event('board:compute-changed'))
      setSavedNote(
        mode === 'cpu'
          ? 'Switched shared local runtime (Chat & Board) to CPU only.'
          : mode === 'gpu'
            ? 'Switched shared local runtime (Chat & Board) to full GPU offloading.'
            : mode === 'auto'
              ? 'Switched shared local runtime GPU placement to Auto.'
              : `Updated shared local runtime GPU layers to ${clampedLayers}.`
      )
    } catch (failure) {
      setCompute(prevCompute)
      setError(boardErrorMessage(failure))
    }
  }

  const saveBoardDefaults = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault()
    setSaving(true)
    setError(null)
    setSavedNote(null)
    try {
      const saved = await boardApi.setSettings(board)
      setBoard(saved)
      setSavedNote('Board defaults saved.')
      onSaved?.()
    } catch (failure) {
      setError(boardErrorMessage(failure))
    } finally {
      setSaving(false)
    }
  }

  const mode = deriveComputeMode(compute)
  const modeBadge =
    mode === 'cpu'
      ? 'CPU only'
      : mode === 'gpu'
        ? 'GPU · All layers'
        : mode === 'custom'
          ? `GPU · ${compute.gpuLayers} layers`
          : 'Auto'

  return (
    <form className="grid gap-4" onSubmit={(event) => void saveBoardDefaults(event)}>
      <section className={`grid gap-3 p-4 ${PANEL_CLASS}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-medium text-neutral-100">
            <Gauge className="h-4 w-4 text-emerald-400" />
            Compute & GPU Offloading
          </div>
          <div className="flex items-center gap-2">
            {compute.gpuAccelerator && (
              <span className="rounded-md border border-neutral-700/80 bg-neutral-950 px-2 py-0.5 text-[11px] text-neutral-300">
                {compute.gpuAccelerator}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
              {mode === 'cpu' && <Cpu className="h-3 w-3" />}
              {modeBadge}
            </span>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-neutral-400">
          Choose whether Waggle Board local models offload to GPU, run on CPU only, or let the
          engine decide automatically.
        </p>
        <Segmented
          label="Board compute mode"
          size="sm"
          value={mode}
          onValueChange={(next) => {
            if (!loading) void applyComputeMode(next as ComputeMode)
          }}
          options={[
            { id: 'auto', label: 'Auto' },
            { id: 'gpu', label: 'GPU (All)' },
            { id: 'cpu', label: 'CPU only' },
            { id: 'custom', label: 'Custom' }
          ]}
        />
        {compute.gpuPlacement === 'manual' && (
          <NumberSliderField
            label="GPU layers"
            value={compute.gpuLayers}
            min={0}
            max={99}
            step={1}
            disabled={loading}
            onChange={(next) => setCompute((prev) => ({ ...prev, gpuLayers: next }))}
            onCommit={(next) => void applyComputeMode('custom', next)}
          />
        )}
      </section>

      <section className={`grid gap-3.5 p-4 ${PANEL_CLASS}`}>
        <div className="flex items-center gap-2 text-sm font-medium text-neutral-100">
          <SlidersHorizontal className="h-4 w-4 text-neutral-400" />
          Default Board Run Limits
        </div>

        <div className="flex items-center justify-between gap-4 rounded-lg border border-neutral-800/80 bg-neutral-950/60 px-3 py-2.5">
          <div className="grid gap-0.5">
            <span className="text-sm font-medium text-neutral-100">Continuous mode</span>
            <span className="text-xs text-neutral-400">
              Keep agents running without pausing at the turn limit
            </span>
          </div>
          <Switch
            aria-label="Run continuously without pausing at the turn limit"
            checked={board.continuous}
            disabled={loading}
            onCheckedChange={(checked) => setBoard((prev) => ({ ...prev, continuous: checked }))}
          />
        </div>

        <div className="space-y-3">
          <NumberSliderField
            label="Max turns per run"
            value={board.maxTurns}
            min={1}
            max={200}
            step={1}
            disabled={loading || board.continuous}
            onChange={(next) => setBoard((prev) => ({ ...prev, maxTurns: next }))}
          />
          <NumberSliderField
            label="Agent replies before check-in"
            value={board.maxAgentRepliesBeforeUser}
            min={1}
            max={50}
            step={1}
            disabled={loading}
            onChange={(next) =>
              setBoard((prev) => ({ ...prev, maxAgentRepliesBeforeUser: next }))
            }
          />
          <NumberSliderField
            label="Max agents per board"
            value={board.maxAgents}
            min={1}
            max={20}
            step={1}
            disabled={loading}
            onChange={(next) => setBoard((prev) => ({ ...prev, maxAgents: next }))}
          />
          <NumberSliderField
            label="Max output tokens"
            value={board.maxOutputTokens ?? DEFAULT_BOARD_SETTINGS.maxOutputTokens ?? 6_144}
            min={512}
            max={MAX_BOARD_OUTPUT_TOKENS}
            step={256}
            disabled={loading || board.maxOutputTokens === null}
            headerExtra={
              <label className="flex items-center gap-1.5 text-[11px] text-neutral-400">
                <span>Unlimited</span>
                <Switch
                  aria-label="Unlimited output tokens"
                  checked={board.maxOutputTokens === null}
                  disabled={loading}
                  onCheckedChange={(checked) =>
                    setBoard((prev) => ({
                      ...prev,
                      maxOutputTokens: checked
                        ? null
                        : (DEFAULT_BOARD_SETTINGS.maxOutputTokens ?? 6_144)
                    }))
                  }
                />
              </label>
            }
            onChange={(next) => setBoard((prev) => ({ ...prev, maxOutputTokens: next }))}
          />
        </div>
      </section>

      <section className={`grid gap-3.5 p-4 ${PANEL_CLASS}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm font-medium text-neutral-100">Deterministic Verification</div>
          <span className="text-[11px] text-neutral-400">Run before marking complete</span>
        </div>
        <Segmented
          label="Default verification mode"
          size="sm"
          value={board.verifyMode}
          onValueChange={(next) =>
            setBoard((prev) => ({ ...prev, verifyMode: next as BoardVerifyMode }))
          }
          options={[
            { id: 'off', label: 'Off' },
            { id: 'typecheck', label: 'Typecheck' },
            { id: 'tests', label: 'Tests' },
            { id: 'custom', label: 'Custom' }
          ]}
        />
        {board.verifyMode === 'custom' && (
          <label className="grid gap-1 text-xs text-neutral-300">
            <span>Custom verification command</span>
            <input
              type="text"
              value={board.verifyCommand}
              placeholder="e.g. npm run lint"
              disabled={loading}
              onChange={(event) =>
                setBoard((prev) => ({ ...prev, verifyCommand: event.target.value }))
              }
              className="w-full rounded-lg border border-neutral-800 bg-neutral-950/70 px-3 py-1.5 text-xs text-neutral-100 placeholder:text-neutral-500"
            />
          </label>
        )}
        <NumberSliderField
          label="Max fix retries on failure"
          value={board.verifyMaxRetries}
          min={0}
          max={2}
          step={1}
          disabled={loading || board.verifyMode === 'off'}
          onChange={(next) => setBoard((prev) => ({ ...prev, verifyMaxRetries: next }))}
        />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="min-h-5 text-xs">
          {error ? (
            <p role="alert" className="text-red-400">
              {error}
            </p>
          ) : savedNote ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-400">
              <Check className="h-3.5 w-3.5" />
              {savedNote}
            </span>
          ) : null}
        </div>
        <Button type="submit" size="sm" disabled={loading || saving}>
          {saving ? 'Saving…' : 'Save board settings'}
        </Button>
      </div>
    </form>
  )
}

export function BoardSettingsSection(): React.JSX.Element {
  return (
    <SettingsCard
      title="Waggle Board"
      summary="Switch between GPU and CPU offloading and set default limits for Board runs."
    >
      <BoardSettingsForm />
    </SettingsCard>
  )
}

export function BoardSettingsDialog({
  open,
  onOpenChange
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}): React.JSX.Element {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1.25rem',
          left: 'auto',
          right: 0,
          top: 0,
          bottom: 0,
          translate: 'none',
          height: '100dvh',
          maxHeight: '100dvh',
          width: 'min(92vw, 30rem)'
        }}
        className="overflow-y-auto rounded-none border-y-0 border-r-0 border-l border-neutral-800 bg-neutral-950 p-6 shadow-2xl data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right"
        aria-label="Board settings"
      >
        <DialogHeader className="shrink-0 space-y-1 pr-8 text-left">
          <DialogTitle>Waggle Board settings</DialogTitle>
          <DialogDescription>
            Switch GPU acceleration and configure default limits for new Board runs.
          </DialogDescription>
          <DialogClose asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              className="absolute right-4 top-4"
              aria-label="Close board settings"
            >
              <X size={16} />
            </Button>
          </DialogClose>
        </DialogHeader>
        <BoardSettingsForm />
      </DialogContent>
    </Dialog>
  )
}
