import { useEffect, useState, type FormEvent } from 'react'
import {
  ArrowUpRight,
  Calculator,
  ClockCounterClockwise,
  Plus,
  Sparkle,
  Terminal,
  X
} from '@phosphor-icons/react'
import type { SkillRevision } from '@offgrid/core/shared/skill-revisions'
import { PageShell } from '@renderer/components/PageShell'
import { Button } from '@renderer/components/ui/button'
import { SKILL_NAME_PATTERN, type SkillDraft } from '../../shared/skill-draft'
import './skills-screen.css'

type SkillEntry = Pick<SkillDraft, 'name' | 'description'>
type SkillTemplate = SkillDraft & { id: string }
const BLANK: SkillDraft = { name: '', description: '', instructions: '' }
const CALCULATOR_EXAMPLE =
  'Create calculator-check. Use the calculator tool to evaluate arithmetic, then show the result and a short explanation. If the tool is unavailable, say so.'

export function SkillsScreen({
  onUseSkill
}: {
  onUseSkill: (name: string) => void
}): React.JSX.Element {
  const [entries, setEntries] = useState<SkillEntry[]>([])
  const [templates, setTemplates] = useState<SkillTemplate[]>([])
  const [saved, setSaved] = useState<SkillDraft | null>(null)
  const [draft, setDraft] = useState<SkillDraft | null>(null)
  const [brief, setBrief] = useState('')
  const [busy, setBusy] = useState<'open' | 'draft' | 'save' | 'history' | null>(null)
  const [problem, setProblem] = useState('')
  const [notice, setNotice] = useState('')
  const [revisions, setRevisions] = useState<SkillRevision[] | null>(null)

  useEffect(() => {
    let mounted = true
    const refresh = (): void => {
      void window.api
        .listSkills()
        .then((skills) => {
          if (mounted) setEntries(skills)
        })
        .catch(() => {
          if (mounted) setProblem('Could not load your skills.')
        })
    }
    refresh()
    void window.api
      .proInvoke?.('pro:skills:presets')
      .then((value) => {
        if (mounted && Array.isArray(value)) setTemplates(value as SkillTemplate[])
      })
      .catch(() => {})
    const unsubscribe = window.api.onSkillsChanged?.(refresh)
    return () => {
      mounted = false
      unsubscribe?.()
    }
  }, [])

  function reset(next: SkillDraft | null, stored: SkillDraft | null = null): void {
    setDraft(next)
    setSaved(stored)
    setBrief('')
    setProblem('')
    setNotice('')
    setRevisions(null)
  }

  async function toggleHistory(): Promise<void> {
    if (revisions) {
      setRevisions(null)
      return
    }
    if (!saved || busy) return
    setBusy('history')
    setProblem('')
    try {
      setRevisions(await window.api.listSkillRevisions(saved.name))
    } catch (error) {
      setProblem(errorMessage(error, 'Could not load revision history.'))
    } finally {
      setBusy(null)
    }
  }

  async function open(name: string): Promise<void> {
    setBusy('open')
    try {
      const skill = await window.api.getSkill(name)
      if (!skill) throw new Error()
      const next = {
        name: skill.name,
        description: skill.description,
        instructions: skill.instructions
      }
      reset(next, next)
    } catch {
      setProblem('Could not open this skill. It may have been removed.')
    } finally {
      setBusy(null)
    }
  }

  async function generate(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (!draft || !brief.trim() || busy) return
    const invoke = window.api.proInvoke
    if (!invoke) {
      setProblem('Skill drafting is unavailable in this window.')
      return
    }
    setBusy('draft')
    setProblem('')
    setNotice('')
    try {
      const current = draft.name && draft.description && draft.instructions ? draft : undefined
      const next = (await invoke('pro:skills:draft', { brief, current })) as SkillDraft
      setDraft({ ...next, name: saved?.name ?? next.name })
      setNotice('Draft ready for your review.')
    } catch (error) {
      setProblem(errorMessage(error, 'Could not generate a skill draft.'))
    } finally {
      setBusy(null)
    }
  }

  async function save(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (!draft || busy) return
    if (!saved && !SKILL_NAME_PATTERN.test(draft.name.trim())) {
      setProblem('Use lowercase letters and numbers separated by hyphens for the command.')
      return
    }
    setBusy('save')
    setProblem('')
    setNotice('')
    try {
      const result = await window.api.saveSkill({
        ...draft,
        name: saved?.name ?? draft.name.trim(),
        command: saved ? { kind: 'update', expected: saved } : { kind: 'create' }
      })
      setEntries((previous) =>
        [...previous.filter((item) => item.name !== result.name), result].sort((left, right) =>
          left.name.localeCompare(right.name)
        )
      )
      setSaved(result)
      setDraft(result)
      setRevisions(null)
      setBrief('')
      setNotice(`Saved /${result.name}.`)
    } catch (error) {
      setProblem(errorMessage(error, 'Could not save this skill.'))
    } finally {
      setBusy(null)
    }
  }

  const edited =
    draft &&
    saved &&
    (draft.description !== saved.description || draft.instructions !== saved.instructions)

  return (
    <PageShell
      fill
      title="Skills"
      description="Create reusable slash commands for your chats."
      actions={
        <Button variant="outline" disabled={!!busy} onClick={() => reset({ ...BLANK })}>
          <Plus size={16} /> New skill
        </Button>
      }
    >
      <div className="skill-workspace">
        <aside className="skill-library" aria-labelledby="installed-skills">
          <h2 id="installed-skills" className="mb-2 text-sm font-semibold text-foreground">
            Installed commands
          </h2>
          {entries.length === 0 && (
            <p className="text-sm text-muted-foreground">No commands installed.</p>
          )}
          {entries.map((item) => (
            <button
              key={item.name}
              type="button"
              disabled={!!busy}
              className="skill-library-item"
              aria-pressed={saved?.name === item.name}
              onClick={() => void open(item.name)}
            >
              <Terminal size={17} className="shrink-0" />
              <span className="grid min-w-0 gap-0.5">
                <code className="truncate">/{item.name}</code>
                <span className="truncate text-sm text-muted-foreground">{item.description}</span>
              </span>
            </button>
          ))}
          {templates.length > 0 && (
            <details className="mt-4 border-t border-border pt-3">
              <summary className="cursor-pointer text-sm font-semibold text-foreground">
                Templates
              </summary>
              {templates.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  className="skill-library-item"
                  disabled={!!busy}
                  onClick={() =>
                    reset({
                      name: template.id,
                      description: template.description.slice(0, 200),
                      instructions: template.instructions
                    })
                  }
                >
                  <Sparkle size={16} className="shrink-0" />
                  <span className="truncate">{template.name}</span>
                </button>
              ))}
            </details>
          )}
        </aside>
        <section className="skill-editor" aria-label="Skill editor">
          {problem && (
            <p role="alert" className="text-sm text-foreground">
              {problem}
            </p>
          )}
          {notice && (
            <p role="status" className="text-sm text-foreground">
              {notice}
            </p>
          )}
          {draft ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-foreground">
                  {saved ? `/${saved.name}` : 'New slash command'}
                </h2>
                <div className="flex gap-2">
                  {saved && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!!busy}
                      aria-expanded={revisions !== null}
                      onClick={() => void toggleHistory()}
                    >
                      <ClockCounterClockwise size={15} /> History
                    </Button>
                  )}
                  {saved && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!!busy || !!edited}
                      onClick={() => onUseSkill(saved.name)}
                    >
                      <ArrowUpRight size={15} /> Use in Chat
                    </Button>
                  )}
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    disabled={!!busy}
                    onClick={() => reset(null)}
                    aria-label="Close skill editor"
                  >
                    <X size={16} />
                  </Button>
                </div>
              </div>
              {revisions && (
                <section aria-label="Skill revision history" className="skill-model-form">
                  {revisions.length ? (
                    revisions.map((revision) => (
                      <div key={revision.id} className="flex items-center justify-between gap-3">
                        <div className="min-w-0 text-sm">
                          <time dateTime={new Date(revision.savedAt).toISOString()}>
                            {new Date(revision.savedAt).toLocaleString()}
                          </time>
                          <p className="truncate text-muted-foreground">{revision.description}</p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!!busy}
                          onClick={() => {
                            if (!saved) return
                            setDraft({
                              name: saved.name,
                              description: revision.description,
                              instructions: revision.instructions
                            })
                            setRevisions(null)
                            setNotice('Previous version loaded as a draft. Save it to restore it.')
                          }}
                        >
                          Load version
                        </Button>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No earlier versions yet.</p>
                  )}
                </section>
              )}
              <form className="skill-model-form" onSubmit={(event) => void generate(event)}>
                <label className="skill-field">
                  {saved || draft.instructions
                    ? 'What should the model change?'
                    : 'What should this skill do?'}
                  <textarea
                    value={brief}
                    maxLength={2000}
                    rows={2}
                    disabled={!!busy}
                    placeholder="Describe the steps or the change you want"
                    onChange={(event) => setBrief(event.target.value)}
                  />
                </label>
                <div className="flex flex-wrap justify-between gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={!!busy}
                    onClick={() => setBrief(CALCULATOR_EXAMPLE)}
                  >
                    <Calculator size={15} /> Calculator example
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    variant="outline"
                    disabled={!!busy || !brief.trim()}
                  >
                    <Sparkle size={15} />
                    {busy === 'draft'
                      ? 'Drafting…'
                      : draft.instructions
                        ? 'Revise with model'
                        : 'Draft with model'}
                  </Button>
                </div>
              </form>
              <form className="grid gap-3" onSubmit={(event) => void save(event)}>
                <div className="skill-fields-pair">
                  <label className="skill-field">
                    Command name
                    <input
                      required
                      value={draft.name}
                      maxLength={60}
                      readOnly={!!saved}
                      placeholder="calculator-check"
                      disabled={!!busy}
                      onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                    />
                  </label>
                  <label className="skill-field">
                    Description
                    <input
                      required
                      value={draft.description}
                      maxLength={200}
                      disabled={!!busy}
                      onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                    />
                  </label>
                </div>
                <label className="skill-field">
                  Instructions
                  <textarea
                    required
                    value={draft.instructions}
                    maxLength={8000}
                    rows={8}
                    disabled={!!busy}
                    onChange={(event) => setDraft({ ...draft, instructions: event.target.value })}
                  />
                </label>
                <Button type="submit" size="sm" className="justify-self-end" disabled={!!busy}>
                  {busy === 'save' ? 'Saving…' : 'Save command'}
                </Button>
              </form>
            </>
          ) : (
            <div className="skill-workspace-empty">
              <Terminal size={28} weight="duotone" />
              <h2 className="text-base font-semibold text-foreground">
                Select a command or create one
              </h2>
              <p className="text-sm text-muted-foreground">
                Saved commands appear when you type / in Chat.
              </p>
            </div>
          )}
        </section>
      </div>
    </PageShell>
  )
}

function errorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof Error)) return fallback
  return (
    error.message.replace(/^Error invoking remote method '[^']+': Error:\s*/i, '').trim() ||
    fallback
  )
}
