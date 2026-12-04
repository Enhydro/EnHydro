import { useId, useState, type CSSProperties } from 'react'
import {
  Compass,
  CrownSimple,
  Hammer,
  MagnifyingGlass,
  PencilSimple,
  ShieldCheck,
  UserCircle,
  UsersThree,
  ArrowRight
} from '@phosphor-icons/react'
import { useBeeTheme, useLabels } from '@renderer/lib/labels'
import type { BoardAgent, BoardMessage, BoardSnapshot } from '../../shared/board'
import { boardConversationMap, SEAT_POINTS } from './board-conversation-map'
import { participantRole, type TaskFamily } from './participant-roles'
import './board-conversation-map.css'

type Point = readonly [number, number]
type Seat = keyof typeof SEAT_POINTS
type SeatPoints = Readonly<Record<Seat, Point>>

// Fill the occupied cells in pairs so small rosters stay centered around the Queen.
const HIVE_WORKER_CELLS = [
  [33, 50],
  [67, 50],
  [26, 23],
  [74, 23],
  [66, 77],
  [34, 77],
  [16, 50],
  [84, 50],
  [42, 23],
  [58, 23],
  [50, 77]
] as const satisfies readonly Point[]

function hiveSeatPoints(seats: readonly Seat[]): SeatPoints {
  const points: Record<Seat, Point> = { ...SEAT_POINTS }
  const workers = seats.filter((seat) => seat !== 'center')
  workers.forEach((seat, index) => {
    const cell = HIVE_WORKER_CELLS[index]
    if (cell) points[seat] = cell
  })
  return points
}

function position([x, y]: Point): CSSProperties {
  return { left: `${x}%`, top: `${y}%` }
}

const TABLE_BOUNDS: CSSProperties = {
  top: `${SEAT_POINTS.north[1]}%`,
  right: `${100 - SEAT_POINTS.east[0]}%`,
  bottom: `${100 - SEAT_POINTS.south[1]}%`,
  left: `${SEAT_POINTS.west[0]}%`
}

function connect([x1, y1]: Point, [x2, y2]: Point): string {
  return `M ${x1} ${y1} L ${x2} ${y2}`
}

function bendBetween(start: number, end: number, hub: number, offset: number): number {
  const midpoint = (start + end) / 2
  const bend = midpoint + (hub - midpoint) * 0.4 + offset
  if (start === end) return bend
  return Math.min(Math.max(start, end), Math.max(Math.min(start, end), bend))
}

function handoff(points: SeatPoints, from: Seat, to: Seat): string {
  const start = points[from]
  const end = points[to]
  if (from === 'hub' || to === 'hub') return connect(start, end)
  const [x1, y1] = start
  const [x2, y2] = end
  const [hubX, hubY] = points.center
  const bendX = bendBetween(x1, x2, hubX, Math.sign(y2 - y1) * 7)
  const bendY = bendBetween(y1, y2, hubY, Math.sign(x1 - x2) * 7)
  return `M ${x1} ${y1} Q ${bendX} ${bendY} ${x2} ${y2}`
}

const ROLE_ICONS = {
  planning: Compass,
  research: MagnifyingGlass,
  building: Hammer,
  review: ShieldCheck,
  writing: PencilSimple,
  custom: UserCircle
} satisfies Record<TaskFamily, typeof UserCircle>

function Honeycomb(): React.JSX.Element {
  return (
    <svg viewBox="0 0 200 173.205" className="board-map-comb" aria-hidden="true">
      <polygon points="4,86.603 52,3.464 148,3.464 196,86.603 148,169.742 52,169.742" />
    </svg>
  )
}

function participantStatus(snapshot: BoardSnapshot, id: string): string {
  if (snapshot.run.state === 'stopped') return 'Finished'
  if (snapshot.generatingAgentId === id && snapshot.run.state === 'running') {
    return snapshot.loadingModel ? 'Loading model' : 'Writing'
  }
  if (snapshot.pausedAgentIds.includes(id)) return 'Paused'
  return snapshot.run.state === 'running' ? 'Listening' : 'Waiting'
}

function messageCount(count: number): string {
  return `${count} ${count === 1 ? 'message' : 'messages'}`
}

function RecentPosts({
  posts,
  agents,
  userLabel,
  onOpenPost
}: {
  posts: readonly BoardMessage[]
  agents: ReadonlyMap<string, BoardAgent>
  userLabel: string
  onOpenPost: (id: string) => void
}): React.JSX.Element {
  return (
    <section aria-label="Recent messages">
      <h4>Recent messages</h4>
      {posts.length === 0 ? (
        <p className="board-map-empty">Messages will appear here as participants post.</p>
      ) : (
        <ol>
          {posts
            .slice()
            .reverse()
            .map((post) => {
              const agent = agents.get(post.agentId ?? '')
              return (
                <li
                  key={post.id}
                  data-role-color={agent ? participantRole(agent).family : undefined}
                >
                  <button type="button" onClick={() => onOpenPost(post.id)}>
                    <span className="board-map-feed-author">{agent?.name ?? userLabel}</span>
                    <span className="board-map-feed-text">{post.text}</span>
                  </button>
                </li>
              )
            })}
        </ol>
      )}
    </section>
  )
}

export function BoardConversationMap({
  snapshot,
  onOpenPost
}: {
  snapshot: BoardSnapshot
  onOpenPost: (id: string) => void
}): React.JSX.Element {
  const bee = useBeeTheme()
  const labels = useLabels()
  const titleId = useId()
  const [focusedConnection, setFocusedConnection] = useState<string | null>(null)
  const { run, messages, generatingAgentId } = snapshot
  const { seats, latest, recentPosts, connections } = boardConversationMap(run.agents, messages)
  const points = bee ? hiveSeatPoints(seats.map(({ seat }) => seat)) : SEAT_POINTS
  const emptyCells = bee ? HIVE_WORKER_CELLS.slice(Math.max(0, seats.length - 1)) : []
  const agentsById = new Map(run.agents.map((agent) => [agent.id, agent]))
  const speakingPost = recentPosts.at(-1)
  const outgoingAgent = speakingPost?.agentId ? agentsById.get(speakingPost.agentId) : undefined
  const outgoingRole = outgoingAgent ? participantRole(outgoingAgent).family : undefined
  const totalPosts = seats.reduce((sum, seat) => sum + seat.sent, 0)
  const totalHandoffs = connections.reduce((sum, connection) => sum + connection.count, 0)
  const running = run.state === 'running'
  const title = bee ? 'Inside the hive' : 'At the meeting table'
  const author = latest?.from || labels.you
  const recipients = latest?.to.join(', ')
  const teamRoute = latest?.source === 'hub' || latest?.targets.includes('hub')
  const activity = latest
    ? recipients
      ? `${author} → ${recipients}`
      : `${author} posted to the ${bee ? 'hive' : 'table'}`
    : 'Waiting for the first message'

  return (
    <section
      aria-labelledby={titleId}
      className="board-conversation-map"
      data-theme={bee ? 'hive' : 'meeting'}
      data-running={running}
      data-connection-focused={focusedConnection !== null}
    >
      <div className="board-map-heading">
        <div>
          <h3 id={titleId}>{title}</h3>
          <p aria-live="polite" aria-atomic="true">
            {activity}
          </p>
        </div>
        <dl className="board-map-activity">
          <div>
            <dt>Participants</dt>
            <dd>{seats.length}</dd>
          </div>
          <div>
            <dt>Messages</dt>
            <dd>{totalPosts}</dd>
          </div>
          <div>
            <dt>Handoffs</dt>
            <dd>{totalHandoffs}</dd>
          </div>
        </dl>
      </div>
      <div className="board-map-content">
        <div className="board-map-stage">
          <div className="board-map-floor" data-dense={seats.length > 4}>
            <div
              className="board-map-hub"
              style={bee ? undefined : TABLE_BOUNDS}
              aria-hidden="true"
            >
              {bee ? <Honeycomb /> : null}
            </div>
            {emptyCells.map((cell) => (
              <div
                key={cell.join('-')}
                className="board-map-hive-vacancy"
                style={position(cell)}
                aria-hidden="true"
              />
            ))}
            {teamRoute ? (
              <span className="board-map-broadcast" style={position(points.hub)} aria-hidden="true">
                {bee ? 'Hive' : 'Board'}
              </span>
            ) : null}
            <svg
              className="board-map-lines"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {connections.map(({ from, to }) => {
                const id = `${from.seat}-${to.seat}`
                return (
                  <path
                    key={id}
                    data-role-color={participantRole(from.agent).family}
                    data-focused={focusedConnection === id}
                    className="board-map-connection"
                    d={handoff(points, from.seat, to.seat)}
                  />
                )
              })}
              {latest?.targets.map((seat) => {
                const path = handoff(points, latest.source, seat)
                return (
                  <g
                    key={`${latest.id}-${seat}`}
                    data-role-color={outgoingRole}
                    className="board-map-live-route"
                  >
                    <path className="board-map-route" d={path} />
                    <path className="board-map-packet" pathLength={100} d={path} />
                  </g>
                )
              })}
            </svg>
            <ul className="board-map-seats" aria-label={bee ? 'Hive positions' : 'Table seats'}>
              {seats.map(({ agent, seat, relatedPost, sent }) => {
                const active = running && generatingAgentId === agent.id
                const role = participantRole(agent)
                const lead = seat === 'center'
                const leadTitle = bee ? 'Queen' : 'Coordinator'
                const roleLabel = lead ? leadTitle : role.label
                const RoleIcon = ROLE_ICONS[role.family]
                const status = participantStatus(snapshot, agent.id)
                const speech = speakingPost?.agentId === agent.id ? speakingPost : undefined
                const jumpPost = speech ?? relatedPost
                const jumpTitle = speech
                  ? `Jump to the message shown above ${agent.name}`
                  : jumpPost
                    ? sent
                      ? `Jump to ${agent.name}’s latest message`
                      : `Jump to a message addressed to ${agent.name}`
                    : undefined
                return (
                  <li
                    key={agent.id}
                    className="board-map-seat"
                    style={position(points[seat])}
                    data-active={active}
                    data-lead={lead}
                    data-paused={status === 'Paused'}
                    data-role-color={role.family}
                  >
                    {speech ? (
                      <p key={speech.id} className="board-map-bubble" aria-hidden="true">
                        <span>{speech.text}</span>
                      </p>
                    ) : null}
                    <button
                      type="button"
                      disabled={!jumpPost}
                      className="board-map-participant"
                      aria-label={`${agent.name}, ${lead ? `${leadTitle} · ${role.label}` : roleLabel}, ${status}, ${messageCount(sent)}`}
                      title={jumpTitle}
                      onClick={() => {
                        if (jumpPost) onOpenPost(jumpPost.id)
                      }}
                    >
                      <span className="board-map-avatar" aria-hidden="true">
                        {bee ? (
                          <span className="board-map-bee-portrait" data-queen={lead}>
                            {lead ? (
                              <CrownSimple className="board-map-queen-crown" weight="fill" />
                            ) : null}
                          </span>
                        ) : (
                          <UserCircle size={38} weight={active ? 'fill' : 'duotone'} />
                        )}
                        {!(bee && lead) ? (
                          <span className="board-map-role-icon">
                            {lead ? (
                              <UsersThree size={13} weight="fill" />
                            ) : (
                              <RoleIcon size={13} weight="bold" />
                            )}
                          </span>
                        ) : null}
                      </span>
                      <span className="board-map-name">{agent.name}</span>
                      <span className="board-map-seat-meta">
                        <span className="board-map-role" title={agent.role || undefined}>
                          {roleLabel}
                        </span>
                        <span className="board-map-status" title={messageCount(sent)}>
                          {active || status === 'Paused' ? `${status} · ` : ''}
                          {sent}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
        <aside className="board-map-feed">
          <section aria-label="Agent handoffs" className="board-map-handoffs">
            <h4>Agent handoffs</h4>
            {connections.length ? (
              <ul>
                {connections.map(({ from, to, count }) => {
                  const id = `${from.seat}-${to.seat}`
                  return (
                    <li key={id} data-role-color={participantRole(from.agent).family}>
                      <button
                        type="button"
                        className="board-map-connection-count"
                        aria-label={`${from.agent.name} to ${to.agent.name}, ${messageCount(count)}`}
                        aria-pressed={focusedConnection === id}
                        onClick={() =>
                          setFocusedConnection((current) => (current === id ? null : id))
                        }
                      >
                        <span>
                          {from.agent.name} <ArrowRight size={12} aria-hidden="true" />{' '}
                          {to.agent.name}
                        </span>
                        <span>{messageCount(count)}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="board-map-empty">Replies and mentions between agents appear here.</p>
            )}
          </section>
          <RecentPosts
            posts={recentPosts}
            agents={agentsById}
            userLabel={labels.you}
            onOpenPost={onOpenPost}
          />
        </aside>
      </div>
    </section>
  )
}
