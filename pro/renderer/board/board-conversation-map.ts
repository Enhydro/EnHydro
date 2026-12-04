import { boardCoordinator, type BoardAgent, type BoardMessage } from '../../shared/board'

const HUB = 'hub'

type Seat = Exclude<keyof typeof SEAT_POINTS, typeof HUB>

const SEATS: readonly (readonly Seat[])[] = [
  [],
  ['west'],
  ['west', 'east'],
  ['northWest', 'northEast', 'south'],
  ['northWest', 'northEast', 'southWest', 'southEast'],
  ['northWest', 'north', 'northEast', 'southWest', 'southEast'],
  ['northWest', 'northEast', 'east', 'southEast', 'southWest', 'west'],
  ['northWest', 'north', 'northEast', 'east', 'southEast', 'southWest', 'west'],
  ['northWest', 'north', 'northEast', 'east', 'southEast', 'south', 'southWest', 'west']
]

export const SEAT_POINTS = {
  hub: [50, 8],
  center: [50, 50],
  west: [16, 50],
  east: [84, 50],
  northWest: [30, 24],
  north: [50, 24],
  northEast: [70, 24],
  southWest: [30, 77],
  south: [50, 77],
  southEast: [70, 77]
} as const satisfies Record<string, readonly [number, number]>

interface ParticipantSeat {
  agent: BoardAgent
  seat: Seat
  relatedPost?: BoardMessage
  sent: number
}

interface ConversationHandoff {
  id: string
  from: string | null
  to: string[]
  source: Seat | typeof HUB
  targets: (Seat | typeof HUB)[]
}

interface AgentConnection {
  from: ParticipantSeat
  to: ParticipantSeat
  count: number
}

function seatParticipants(
  agents: readonly BoardAgent[],
  posts: readonly BoardMessage[],
  postsById: ReadonlyMap<string, BoardMessage>
): ParticipantSeat[] {
  const lastPostByAgent = new Map<string, BoardMessage>()
  const lastPostToAgent = new Map<string, BoardMessage>()
  const sentByAgent = new Map<string, number>()
  for (const message of posts) {
    for (const recipient of addressedAgents(message, postsById.get(message.replyTo ?? ''))) {
      lastPostToAgent.set(recipient, message)
    }
    if (message.authorKind !== 'agent' || !message.agentId) continue
    lastPostByAgent.set(message.agentId, message)
    sentByAgent.set(message.agentId, (sentByAgent.get(message.agentId) ?? 0) + 1)
  }
  const coordinator = boardCoordinator(agents)
  if (!coordinator) return []
  const seatedAgents = [coordinator, ...agents.filter((agent) => agent.id !== coordinator.id)]
  const outerSeats = SEATS[Math.min(agents.length - 1, SEATS.length - 1)] ?? []
  const layout: Seat[] = ['center', ...outerSeats]
  return layout.flatMap((seat, index) => {
    const agent = seatedAgents[index]
    return agent
      ? [
          {
            agent,
            seat,
            relatedPost: lastPostByAgent.get(agent.id) ?? lastPostToAgent.get(agent.id),
            sent: sentByAgent.get(agent.id) ?? 0
          }
        ]
      : []
  })
}

function addressedAgents(post: BoardMessage, reply: BoardMessage | undefined): Set<string> {
  const targets = new Set(post.mentions)
  if (reply?.authorKind === 'agent' && reply.agentId) targets.add(reply.agentId)
  targets.delete(post.agentId ?? '')
  return targets
}

function describeHandoff(
  last: BoardMessage,
  reply: BoardMessage | undefined,
  seats: readonly ParticipantSeat[]
): ConversationHandoff {
  const seatByAgent = new Map(seats.map((item) => [item.agent.id, item]))
  const author = seatByAgent.get(last.agentId ?? '')
  const recipients = [...addressedAgents(last, reply)].flatMap((id) => {
    const item = seatByAgent.get(id)
    return item ? [item] : []
  })
  const targets: (Seat | typeof HUB)[] = recipients.map((item) => item.seat)
  if (author && (recipients.length === 0 || reply?.authorKind === 'user')) targets.push(HUB)
  return {
    id: last.id,
    from: author?.agent.name ?? null,
    to: recipients.map((item) => item.agent.name),
    source: author?.seat ?? HUB,
    targets
  }
}

function countConnections(
  posts: readonly BoardMessage[],
  seats: readonly ParticipantSeat[],
  postsById: ReadonlyMap<string, BoardMessage>
): AgentConnection[] {
  const seatByAgent = new Map(seats.map((item) => [item.agent.id, item]))
  const connections = new Map<string, AgentConnection>()
  for (const post of posts) {
    if (post.authorKind !== 'agent' || !post.agentId) continue
    const from = seatByAgent.get(post.agentId)
    if (!from) continue
    for (const id of addressedAgents(post, postsById.get(post.replyTo ?? ''))) {
      const to = seatByAgent.get(id)
      if (!to) continue
      const key = JSON.stringify([from.agent.id, id])
      const connection = connections.get(key) ?? { from, to, count: 0 }
      connection.count += 1
      connections.set(key, connection)
    }
  }
  return [...connections.values()]
}

export function boardConversationMap(
  agents: readonly BoardAgent[],
  messages: readonly BoardMessage[]
): {
  seats: ParticipantSeat[]
  recentPosts: BoardMessage[]
  connections: AgentConnection[]
  latest?: ConversationHandoff
} {
  const posts = messages.filter(
    (message) => message.authorKind === 'agent' || message.authorKind === 'user'
  )
  const postsById = new Map(posts.map((post) => [post.id, post]))
  const seats = seatParticipants(agents, posts, postsById)
  const last = posts.at(-1)
  const latest = last && describeHandoff(last, postsById.get(last.replyTo ?? ''), seats)
  return {
    seats,
    recentPosts: posts.slice(-8),
    connections: countConnections(posts, seats, postsById),
    latest
  }
}
