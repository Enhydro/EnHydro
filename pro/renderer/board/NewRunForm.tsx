import { useState } from 'react'
import { Plus } from '@phosphor-icons/react'
import { Button } from '@renderer/components/ui/button'
import { useLabels } from '@renderer/lib/labels'
import {
  DEFAULT_RUN_LIMITS,
  MAX_BOARD_OUTPUT_TOKENS,
  type BoardSnapshot,
  type BoardVerifyMode
} from '../../shared/board'
import {
  agentDraftsProblem,
  DEFAULT_AGENT_DRAFTS,
  emptyAgentDraft,
  MAX_AGENTS,
  MIN_AGENTS,
  toAgentSetups,
  withJob,
  type AgentDraft,
  type AgentSetup
} from './agentDrafts'
import { AgentFields } from './AgentFields'
import { boardApi, boardErrorMessage } from './boardApi'
import { BoardError } from './BoardError'
import { FIELD_CLASS } from './styles'
import type { ProjectOption } from './useProjects'
import { useBoardTools } from './useBoardTools'
import { useInstalledSkills } from './useInstalledSkills'
import { useBoardChats } from './useBoardChats'
import { useBoardModels } from './useBoardModels'

export function NewRunForm({
  projects,
  projectsError,
  onStarted,
  onCancel
}: {
  projects: readonly ProjectOption[]
  projectsError: string | null
  onStarted: (snapshot: BoardSnapshot) => void
  onCancel?: () => void
}): React.JSX.Element {
  const labels = useLabels()
  const [goal, setGoal] = useState('')
  const [projectId, setProjectId] = useState('')
  const [conversationId, setConversationId] = useState('')
  const { chats, error: chatsError } = useBoardChats()
  const [drafts, setDrafts] = useState<readonly AgentDraft[]>(DEFAULT_AGENT_DRAFTS)
  const [moderatorKey, setModeratorKey] = useState('')
  const [continuous, setContinuous] = useState(false)
  const [capOutput, setCapOutput] = useState(true)
  const [tokenLimit, setTokenLimit] = useState(String(DEFAULT_RUN_LIMITS.maxOutputTokens))
  const [verifyMode, setVerifyMode] = useState<BoardVerifyMode>('off')
  const [verifyCommand, setVerifyCommand] = useState('')
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { tools, error: toolsError } = useBoardTools()
  const { skills, error: skillsError } = useInstalledSkills()
  const { models, error: modelsError, loading: loadingModels, defaultModel } = useBoardModels()

  const changeDraft = (key: number, change: Partial<AgentSetup>): void =>
    setDrafts((current) =>
      current.map((draft) => (draft.key === key ? { ...draft, ...change } : draft))
    )

  const start = async (): Promise<void> => {
    if (starting || loadingModels) return
    const maxOutputTokens = continuous && !capOutput ? null : Number(tokenLimit)
    const tokenProblem =
      maxOutputTokens !== null &&
      (!Number.isInteger(maxOutputTokens) ||
        maxOutputTokens < 1 ||
        maxOutputTokens > MAX_BOARD_OUTPUT_TOKENS)
        ? `Set an output token limit between 1 and ${MAX_BOARD_OUTPUT_TOKENS.toLocaleString()}.`
        : null
    const problem = goal.trim()
      ? (agentDraftsProblem(drafts) ?? tokenProblem)
      : 'Describe the goal of the run.'
    setError(problem)
    if (problem) return
    setStarting(true)
    try {
      onStarted(
        await boardApi.start({
          goal: goal.trim(),
          projectId: projectId || null,
          ...(conversationId ? { conversationId } : {}),
          ...(continuous ? { continuous } : {}),
          ...(maxOutputTokens !== DEFAULT_RUN_LIMITS.maxOutputTokens ? { maxOutputTokens } : {}),
          ...(verifyMode !== 'off' ? { verifyMode } : {}),
          ...(verifyMode === 'custom' && verifyCommand.trim()
            ? { verifyCommand: verifyCommand.trim() }
            : {}),
          agents: toAgentSetups(drafts, defaultModel?.id).map((agent, index) =>
            String(drafts[index]?.key) === moderatorKey ? { ...agent, moderator: true } : agent
          )
        })
      )
    } catch (failure) {
      console.error('[board] could not start a run', failure)
      setError(boardErrorMessage(failure))
    } finally {
      setStarting(false)
    }
  }

  return (
    <form
      aria-label="New run"
      noValidate
      className="board-setup w-full space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        void start()
      }}
    >
      <label htmlFor="board-goal" className="block space-y-1 text-xs text-neutral-300">
        <span className="block">Goal</span>
        <textarea
          id="board-goal"
          required
          rows={3}
          value={goal}
          onChange={(event) => setGoal(event.target.value)}
          placeholder="What should the agents work out?"
          className={`resize-y ${FIELD_CLASS}`}
        />
      </label>

      <div className="board-setup-links">
        <div className="space-y-1">
          <label htmlFor="board-project" className="block text-xs text-neutral-300">
            {`${labels.project} (optional)`}
          </label>
          <select
            id="board-project"
            value={projectId}
            onChange={(event) => {
              setProjectId(event.target.value)
              if (event.target.value) setConversationId('')
            }}
            aria-describedby="board-project-help"
            className={FIELD_CLASS}
          >
            <option value="">No project</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
          <p id="board-project-help" className="text-[11px] text-neutral-500">
            Choose a project to post directly on its board.
          </p>
          {projectsError ? (
            <BoardError message={`Could not list projects. ${projectsError}`} />
          ) : null}
        </div>

        <div className="space-y-1 text-xs text-neutral-300">
          <label htmlFor="board-chat" className="block">
            Linked chat (optional)
          </label>
          <select
            id="board-chat"
            value={conversationId}
            onChange={(event) => {
              setConversationId(event.target.value)
              if (event.target.value) setProjectId('')
            }}
            aria-describedby="board-chat-help"
            className={FIELD_CLASS}
          >
            <option value="">No linked chat</option>
            {chats.map((chat) => (
              <option key={chat.id} value={chat.id}>
                {chat.title || 'Untitled chat'}
              </option>
            ))}
          </select>
          <span id="board-chat-help" className="block text-[11px] text-neutral-500">
            New messages in the linked chat guide the agents while this run is open.
          </span>
          {chatsError ? <BoardError message={`Could not list chats. ${chatsError}`} /> : null}
        </div>
      </div>

      <section
        aria-label="Installed models"
        className="space-y-1 rounded-lg border border-neutral-800 p-3"
      >
        <h3 className="text-sm font-medium">Installed models</h3>
        <p className="text-xs text-neutral-400">
          {loadingModels
            ? 'Checking the Models list…'
            : models.length > 0
              ? 'Choose from your installed text and vision models in each agent’s Model menu.'
              : 'Install a text or vision model in Models to assign it to an agent.'}
        </p>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium">{labels.agents}</h3>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={drafts.length >= MAX_AGENTS}
          onClick={() =>
            setDrafts((current) =>
              current.length < MAX_AGENTS ? [...current, emptyAgentDraft(current)] : current
            )
          }
        >
          <Plus className="h-3.5 w-3.5" />
          {labels.addAgent}
        </Button>
      </div>
      <div className="board-setup-roster">
        {drafts.map((draft, index) => (
          <AgentFields
            key={draft.key}
            position={index + 1}
            draft={draft}
            models={models}
            defaultModel={defaultModel}
            tools={tools}
            skills={skills}
            onChange={(change) => changeDraft(draft.key, change)}
            onPickJob={(jobId) =>
              setDrafts((current) =>
                current.map((other) =>
                  other.key === draft.key ? withJob(other, jobId, current) : other
                )
              )
            }
            onRemove={
              drafts.length > MIN_AGENTS
                ? () => {
                    setDrafts((current) => current.filter((other) => other.key !== draft.key))
                    if (String(draft.key) === moderatorKey) setModeratorKey('')
                  }
                : undefined
            }
          />
        ))}
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <label htmlFor="board-moderator" className="space-y-1 text-xs text-neutral-300">
          <span className="block">{labels.moderator}</span>
          <select
            id="board-moderator"
            value={moderatorKey}
            onChange={(event) => setModeratorKey(event.target.value)}
            className={FIELD_CLASS}
          >
            <option value="">Automatic</option>
            {drafts.map((draft, index) => (
              <option key={draft.key} value={draft.key}>
                {draft.name.trim() || `${labels.agent} ${index + 1}`}
              </option>
            ))}
          </select>
        </label>
        <div className="grid gap-2 rounded-lg border border-neutral-800/80 bg-neutral-950/50 p-3">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="board-token-limit" className="text-xs font-medium text-neutral-300">
              Output token limit
            </label>
            <div className="flex items-center rounded-md border border-transparent bg-transparent px-1.5 py-0.5 transition-colors hover:border-neutral-700/90 hover:bg-neutral-950/80 focus-within:border-emerald-500/50 focus-within:bg-neutral-950">
              <input
                id="board-token-limit"
                type="number"
                min={1}
                max={MAX_BOARD_OUTPUT_TOKENS}
                required={!continuous || capOutput}
                disabled={continuous && !capOutput}
                value={tokenLimit}
                onChange={(event) => setTokenLimit(event.target.value)}
                className="w-16 cursor-text bg-transparent text-right text-xs font-medium tabular-nums text-neutral-100 [appearance:textfield] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
            </div>
          </div>
          <input
            type="range"
            aria-label="Output token limit slider"
            min={256}
            max={MAX_BOARD_OUTPUT_TOKENS}
            step={256}
            disabled={continuous && !capOutput}
            value={Math.max(
              256,
              Math.min(
                MAX_BOARD_OUTPUT_TOKENS,
                Number(tokenLimit) || DEFAULT_RUN_LIMITS.maxOutputTokens || 6_144
              )
            )}
            onChange={(event) => setTokenLimit(event.target.value)}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-neutral-800 accent-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>
      </div>
      <div className="space-y-2 text-xs text-neutral-300">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={continuous}
            onChange={(event) => setContinuous(event.target.checked)}
          />
          Continue until stopped
        </label>
        {continuous ? (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={capOutput}
              onChange={(event) => setCapOutput(event.target.checked)}
            />
            Limit total output tokens
          </label>
        ) : null}
        <div className="grid gap-2 sm:grid-cols-2">
          <label htmlFor="board-verify-mode" className="space-y-1 text-xs text-neutral-300">
            <span className="block">Deterministic verification</span>
            <select
              id="board-verify-mode"
              value={verifyMode}
              onChange={(event) => setVerifyMode(event.target.value as BoardVerifyMode)}
              className={FIELD_CLASS}
            >
              <option value="off">Off</option>
              <option value="typecheck">Typecheck</option>
              <option value="tests">Tests</option>
              <option value="custom">Custom command</option>
            </select>
          </label>
          {verifyMode === 'custom' ? (
            <label htmlFor="board-verify-command" className="space-y-1 text-xs text-neutral-300">
              <span className="block">Verification command</span>
              <input
                id="board-verify-command"
                type="text"
                value={verifyCommand}
                onChange={(event) => setVerifyCommand(event.target.value)}
                placeholder="e.g. npm run lint"
                className={FIELD_CLASS}
              />
            </label>
          ) : null}
        </div>
      </div>

      {toolsError ? <BoardError message={`Could not list tools. ${toolsError}`} /> : null}
      {skillsError ? <BoardError message={`Could not list skills. ${skillsError}`} /> : null}
      {modelsError ? <BoardError message={`Could not list local models. ${modelsError}`} /> : null}
      {error ? <BoardError message={error} /> : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={starting || loadingModels}>
          {starting ? 'Starting…' : 'Start run'}
        </Button>
        {onCancel ? (
          <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  )
}
