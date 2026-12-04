import { useEffect, useState } from 'react'
import { Clock, Play, Plus, Trash, X } from '@phosphor-icons/react'
import { Segmented } from '@offgrid/operator-ui/operator/segmented'
import { Button } from '@renderer/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@renderer/components/ui/dialog'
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
  onRun
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  settings: GodSettings
  saving: boolean
  saveError: string
  onSave: (name: string, notes: string) => Promise<boolean>
  onRun: (prompt: string) => void
}): React.JSX.Element {
  const [tab, setTab] = useState('personality')
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="god-dialog" aria-label="God Mode settings">
        <DialogHeader>
          <DialogTitle>God Mode settings</DialogTitle>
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
        <Segmented
          label="God Mode settings section"
          size="sm"
          value={tab}
          onValueChange={setTab}
          options={[
            { id: 'personality', label: 'Personality' },
            { id: 'routines', label: 'Routines' }
          ]}
        />
        {tab === 'personality' ? (
          <GodPersonalityForm
            settings={settings}
            saving={saving}
            error={saveError}
            onSave={async (name, notes) => {
              if (await onSave(name, notes)) onOpenChange(false)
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
      className="god-settings-form"
      onSubmit={(event) => {
        event.preventDefault()
        void onSave(name, notes)
      }}
    >
      <label className="god-field">
        Companion name
        <input value={name} maxLength={60} onChange={(event) => setName(event.target.value)} />
      </label>
      <label className="god-field">
        {personality.label} guidance
        <textarea
          value={notes}
          rows={4}
          maxLength={1600}
          placeholder="What should this personality keep in mind?"
          onChange={(event) => setNotes(event.target.value)}
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-foreground">
          {error}
        </p>
      )}
      <Button type="submit" size="sm" disabled={saving} className="justify-self-end">
        {saving ? 'Saving…' : 'Save changes'}
      </Button>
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
              const next = await invokeGod<GodRoutine | null>('god:routines:set-schedule', {
                id: scheduleEditor.id,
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
          <div className="text-sm font-semibold text-foreground">{scheduleEditor.name}</div>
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
              Save schedule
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
                      const result = await invokeGod<{ ok: boolean; routine?: GodRoutine } | null | undefined>(
                        'god:routines:run',
                        routine.id
                      )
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
  completed: 'Scheduled reply saved to God Mode',
  'no-local-model': 'Last run skipped. Choose a local chat model.',
  failed: 'Last scheduled reply failed.',
  interrupted: 'Last scheduled reply was interrupted.'
}
