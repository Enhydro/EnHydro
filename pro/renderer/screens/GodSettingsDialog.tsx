import { useEffect, useState } from 'react'
import { Clock, Play, Plus, Trash, X } from '@phosphor-icons/react'
import { Segmented } from '@offgrid/operator-ui/operator/segmented'
import { Switch } from '@offgrid/operator-ui/operator/animate/switch'
import { Button } from '@renderer/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@renderer/components/ui/dialog'
import { FIELD_CLASS, PANEL_CLASS } from '../board/styles'
import type { GodRoutine, GodSettings } from '../../shared/god-settings'
import { GOD_PERSONALITIES } from '../../shared/god-personalities'
import { invokeGod } from './god-api'

export function GodSettingsDialog({
  open,
  onOpenChange,
  settings,
  saving,
  saveError,
  onSave,
  onSaveSettings,
  onRun
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  settings: GodSettings
  saving: boolean
  saveError: string
  onSave: (name: string, notes: string) => Promise<boolean>
  onSaveSettings: (patch: Partial<GodSettings>) => Promise<boolean>
  onRun: (prompt: string) => void
}): React.JSX.Element {
  const [tab, setTab] = useState('personality')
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
        className="god-dialog overflow-y-auto rounded-none border-y-0 border-r-0 border-l border-neutral-800 bg-neutral-950 p-6 shadow-2xl data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right"
        aria-label="God Mode settings"
      >
        <DialogHeader className="shrink-0 space-y-1 pr-8 text-left">
          <DialogTitle>Assistant Mode settings</DialogTitle>
          <DialogDescription>
            Customize your companion and manage reusable routines.
          </DialogDescription>
          <DialogClose asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              className="absolute right-4 top-4"
              aria-label="Close God Mode settings"
            >
              <X size={16} />
            </Button>
          </DialogClose>
        </DialogHeader>
        <div className="shrink-0">
          <Segmented
            label="Assistant Mode settings section"
            size="sm"
            value={tab}
            onValueChange={setTab}
            options={[
              { id: 'personality', label: 'Personality' },
              { id: 'clock', label: 'Clock & Rules' },
              { id: 'routines', label: 'Routines' }
            ]}
          />
        </div>
        {tab === 'personality' ? (
          <GodPersonalityForm
            settings={settings}
            saving={saving}
            error={saveError}
            onSave={async (name, notes) => {
              if (await onSave(name, notes)) onOpenChange(false)
            }}
          />
        ) : tab === 'clock' ? (
          <GodClockAndRulesForm
            settings={settings}
            saving={saving}
            error={saveError}
            onSaveSettings={async (patch) => {
              if (await onSaveSettings(patch)) onOpenChange(false)
            }}
          />
        ) : (
          <GodRoutines onRun={onRun} />
        )}
      </DialogContent>
    </Dialog>
  )
}

function GodPersonalityForm({
  settings,
  saving,
  error,
  onSave
}: {
  settings: GodSettings
  saving: boolean
  error: string
  onSave: (name: string, notes: string) => Promise<void>
}): React.JSX.Element {
  const [name, setName] = useState(settings.name)
  const [notes, setNotes] = useState(settings.personalityNotes[settings.personality] ?? '')
  const personality = GOD_PERSONALITIES[settings.personality]
  return (
    <form
      className="flex flex-col gap-4 pt-1"
      onSubmit={(event) => {
        event.preventDefault()
        void onSave(name, notes)
      }}
    >
      <div className={`grid gap-3 p-4 ${PANEL_CLASS}`}>
        <label className="grid gap-1.5 text-xs font-medium text-neutral-300">
          Companion name
          <input
            value={name}
            maxLength={60}
            className={FIELD_CLASS}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label className="grid gap-1.5 text-xs font-medium text-neutral-300">
          {personality.label} guidance
          <textarea
            value={notes}
            rows={4}
            maxLength={1600}
            className={`resize-y ${FIELD_CLASS}`}
            placeholder="What should this personality keep in mind?"
            onChange={(event) => setNotes(event.target.value)}
          />
        </label>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}
      <div className="flex justify-end">
        <Button type="submit" size="sm" disabled={saving}>
          {saving ? 'Saving…' : 'Save changes'}
        </Button>
      </div>
    </form>
  )
}

function GodClockAndRulesForm({
  settings,
  saving,
  error,
  onSaveSettings
}: {
  settings: GodSettings
  saving: boolean
  error: string
  onSaveSettings: (patch: Partial<GodSettings>) => Promise<void>
}): React.JSX.Element {
  const [proactiveEnabled, setProactiveEnabled] = useState(settings.proactiveEnabled)
  const [morningBriefTime, setMorningBriefTime] = useState(settings.morningBriefTime)
  const [meetingPrepMinutes, setMeetingPrepMinutes] = useState(settings.meetingPrepMinutes)
  const [rules, setRules] = useState<string[]>(settings.rules)
  const [newRule, setNewRule] = useState('')

  useEffect(() => {
    setProactiveEnabled(settings.proactiveEnabled)
    setMorningBriefTime(settings.morningBriefTime)
    setMeetingPrepMinutes(settings.meetingPrepMinutes)
    setRules(settings.rules)
  }, [settings])

  const addRule = (): void => {
    const trimmed = newRule.trim()
    if (!trimmed) return
    setRules((prev) => [...prev, trimmed].slice(0, 30))
    setNewRule('')
  }

  return (
    <form
      className="flex flex-col gap-4 pt-1"
      onSubmit={(event) => {
        event.preventDefault()
        void onSaveSettings({
          proactiveEnabled,
          morningBriefTime,
          meetingPrepMinutes,
          rules
        })
      }}
    >
      <section className={`grid gap-3 p-4 ${PANEL_CLASS}`}>
        <div className="flex items-center justify-between gap-4 rounded-lg border border-neutral-800/80 bg-neutral-950/60 px-3 py-2.5">
          <div className="grid gap-0.5">
            <span className="text-sm font-medium text-neutral-100">Proactive briefs & prep</span>
            <span className="text-xs text-neutral-400">
              Send morning briefs and pre-meeting reminders automatically
            </span>
          </div>
          <Switch
            aria-label="Proactive morning brief and meeting prep"
            checked={proactiveEnabled}
            onCheckedChange={setProactiveEnabled}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1.5 rounded-lg border border-neutral-800/80 bg-neutral-950/50 p-3 text-xs font-medium text-neutral-300">
            Morning brief time
            <input
              type="time"
              required
              disabled={!proactiveEnabled}
              value={morningBriefTime}
              className={FIELD_CLASS}
              onChange={(event) => setMorningBriefTime(event.target.value)}
            />
          </label>
          <div className="grid gap-2 rounded-lg border border-neutral-800/80 bg-neutral-950/50 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-neutral-300">
                Meeting prep (min)
              </span>
              <div className="flex items-center rounded-md border border-transparent bg-transparent px-1.5 py-0.5 transition-colors hover:border-neutral-700/90 hover:bg-neutral-950/80 focus-within:border-emerald-500/50 focus-within:bg-neutral-950">
                <input
                  type="number"
                  aria-label="Meeting prep (minutes before)"
                  min={0}
                  max={120}
                  step={5}
                  disabled={!proactiveEnabled}
                  value={meetingPrepMinutes}
                  className="w-12 cursor-text bg-transparent text-right text-xs font-medium tabular-nums text-neutral-100 [appearance:textfield] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  onChange={(event) =>
                    setMeetingPrepMinutes(
                      Math.max(0, Math.min(120, Number(event.target.value) || 0))
                    )
                  }
                />
              </div>
            </div>
            <input
              type="range"
              aria-label="Meeting prep minutes slider"
              min={0}
              max={120}
              step={5}
              disabled={!proactiveEnabled}
              value={meetingPrepMinutes}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-neutral-800 accent-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
              onChange={(event) =>
                setMeetingPrepMinutes(Math.max(0, Math.min(120, Number(event.target.value) || 0)))
              }
            />
          </div>
        </div>
      </section>
      <section className={`grid gap-2.5 p-4 ${PANEL_CLASS}`}>
        <span className="text-xs font-medium text-neutral-300">Standing rules</span>
        <div className="flex gap-2">
          <input
            className={FIELD_CLASS}
            value={newRule}
            maxLength={300}
            placeholder="e.g., Keep morning briefs under 5 bullets"
            onChange={(event) => setNewRule(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                addRule()
              }
            }}
          />
          <Button type="button" variant="outline" size="sm" onClick={addRule}>
            <Plus size={14} /> Add
          </Button>
        </div>
        {rules.length > 0 && (
          <ul className="m-0 grid list-none gap-1.5 p-0">
            {rules.map((rule, index) => (
              <li
                key={`${index}-${rule}`}
                className="flex items-center justify-between gap-2 rounded-lg border border-neutral-800/80 bg-neutral-950/50 px-3 py-1.5 text-xs"
              >
                <span className="min-w-0 truncate text-neutral-200" title={rule}>
                  {rule}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove rule ${index + 1}`}
                  onClick={() => setRules((prev) => prev.filter((_, i) => i !== index))}
                >
                  <Trash size={14} />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}
      <div className="flex justify-end">
        <Button type="submit" size="sm" disabled={saving}>
          {saving ? 'Saving…' : 'Save clock & rules'}
        </Button>
      </div>
    </form>
  )
}

function GodRoutines({ onRun }: { onRun: (prompt: string) => void }): React.JSX.Element {
  const [routines, setRoutines] = useState<GodRoutine[]>([])
  const [name, setName] = useState('')
  const [prompt, setPrompt] = useState('')
  const [time, setTime] = useState('08:30')
  const [daily, setDaily] = useState(false)
  const [scheduleEditor, setScheduleEditor] = useState<GodRoutine | null>(null)
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true
    const refresh = (initial = false): void => {
      void invokeGod<GodRoutine[]>('god:routines:list')
        .then((value) => {
          if (mounted && Array.isArray(value)) setRoutines(value)
        })
        .catch(() => {
          if (mounted && initial) setError('Could not load routines.')
        })
        .finally(() => {
          if (mounted && initial) setBusy(false)
        })
    }
    refresh(true)
    const timer = window.setInterval(refresh, 5000)
    return () => {
      mounted = false
      window.clearInterval(timer)
    }
  }, [])

  async function change(action: () => Promise<void>): Promise<void> {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch {
      setError('Could not update the routine. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="god-settings-form" aria-busy={busy}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Daily routines use a local chat model while the app is running. Replies appear in God
          Mode.
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy || adding || !!scheduleEditor}
          onClick={() => setAdding(true)}
        >
          <Plus size={15} /> Add routine
        </Button>
      </div>
      {adding && (
        <form
          className="god-settings-form rounded-lg border border-border p-3"
          onSubmit={(event) => {
            event.preventDefault()
            if (!name.trim() || !prompt.trim()) return
            void change(async () => {
              const added = await invokeGod<GodRoutine | null>('god:routines:add', {
                name: name.trim(),
                prompt: prompt.trim(),
                schedule: time,
                daily
              })
              if (!added) throw new Error()
              setRoutines((previous) => [...previous, added])
              setName('')
              setPrompt('')
              setTime('08:30')
              setDaily(false)
              setAdding(false)
            })
          }}
        >
          <label className="god-field">
            Name
            <input
              required
              value={name}
              maxLength={100}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <label className="god-field">
            Prompt
            <textarea
              required
              rows={3}
              maxLength={8000}
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={daily}
              onChange={(event) => setDaily(event.target.checked)}
            />
            Run daily
          </label>
          {daily && (
            <label className="god-field justify-self-start">
              Local time
              <input
                required
                type="time"
                value={time}
                onChange={(event) => setTime(event.target.value)}
              />
            </label>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => setAdding(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={busy}>
              Save routine
            </Button>
          </div>
        </form>
      )}
      {scheduleEditor && (
        <form
          className="god-settings-form rounded-lg border border-border p-3"
          onSubmit={(event) => {
            event.preventDefault()
            void change(async () => {
              const next = await invokeGod<GodRoutine | null>('god:routines:update', {
                id: scheduleEditor.id,
                name: scheduleEditor.name,
                prompt: scheduleEditor.prompt,
                enabled: scheduleEditor.enabled,
                daily: !!scheduleEditor.daily,
                schedule: scheduleEditor.schedule
              })
              if (!next) throw new Error()
              setRoutines((previous) =>
                previous.map((routine) => (routine.id === next.id ? next : routine))
              )
              setScheduleEditor(null)
            })
          }}
        >
          <label className="god-field">
            Name
            <input
              required
              maxLength={100}
              value={scheduleEditor.name}
              onChange={(event) =>
                setScheduleEditor({ ...scheduleEditor, name: event.target.value })
              }
            />
          </label>
          <label className="god-field">
            Prompt
            <textarea
              required
              rows={3}
              maxLength={8000}
              value={scheduleEditor.prompt}
              onChange={(event) =>
                setScheduleEditor({ ...scheduleEditor, prompt: event.target.value })
              }
            />
          </label>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={scheduleEditor.enabled}
                onChange={(event) =>
                  setScheduleEditor({ ...scheduleEditor, enabled: event.target.checked })
                }
              />
              Enabled
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!scheduleEditor.daily}
                onChange={(event) =>
                  setScheduleEditor({ ...scheduleEditor, daily: event.target.checked })
                }
              />
              Run daily
            </label>
          </div>
          {scheduleEditor.daily && (
            <label className="god-field justify-self-start">
              Local time
              <input
                type="time"
                required
                value={scheduleEditor.schedule}
                onChange={(event) =>
                  setScheduleEditor({ ...scheduleEditor, schedule: event.target.value })
                }
              />
            </label>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => setScheduleEditor(null)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={busy}>
              Save routine
            </Button>
          </div>
        </form>
      )}
      {error && (
        <p role="alert" className="text-sm text-foreground">
          {error}
        </p>
      )}
      {routines.length ? (
        <ul className="m-0 grid list-none gap-2 p-0">
          {routines.map((routine) => (
            <li
              key={routine.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
            >
              <div className="min-w-0">
                <h3 className="text-sm font-medium text-foreground">{routine.name}</h3>
                <p className="truncate text-sm text-muted-foreground" title={routine.prompt}>
                  {routine.daily ? `Daily at ${routine.schedule}` : 'On demand'} · {routine.prompt}
                </p>
                {routine.lastScheduledResult && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {routineStatus[routine.lastScheduledResult]}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={busy || adding || !!scheduleEditor}
                  aria-label={`Edit schedule for ${routine.name}`}
                  onClick={() => setScheduleEditor(routine)}
                >
                  <Clock size={16} />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  aria-label={`Run ${routine.name}`}
                  onClick={() => {
                    void change(async () => {
                      const result = await invokeGod<
                        { ok: boolean; routine?: GodRoutine } | null | undefined
                      >('god:routines:run', routine.id)
                      if (!result?.ok || !result.routine) throw new Error()
                      onRun(result.routine.prompt)
                    })
                  }}
                >
                  <Play size={15} /> Run
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={busy}
                  aria-label={`Remove ${routine.name}`}
                  onClick={() => {
                    void change(async () => {
                      const removed = await invokeGod<boolean>('god:routines:remove', routine.id)
                      if (!removed) throw new Error()
                      setRoutines((previous) => previous.filter(({ id }) => id !== routine.id))
                    })
                  }}
                >
                  <Trash size={16} />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        !busy &&
        !error && (
          <p className="rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground">
            No saved routines.
          </p>
        )
      )}
    </div>
  )
}

const routineStatus: Record<NonNullable<GodRoutine['lastScheduledResult']>, string> = {
  running: 'Scheduled reply in progress',
  completed: 'Scheduled reply saved to Assistant Mode',
  'no-local-model': 'Last run skipped. Choose a local chat model.',
  failed: 'Last scheduled reply failed.',
  interrupted: 'Last scheduled reply was interrupted.'
}
