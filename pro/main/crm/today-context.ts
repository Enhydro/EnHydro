import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { getIcsCalendarUrl } from './ics-calendar'

type ProDbApi = Pick<ProMainApi, 'getDB'>

export interface TodayEventItem {
  id: number
  title: string
  startTs: number
  endTs: number
  location: string | null
  source: string
}

export interface TodayTodoItem {
  id: number
  text: string
  due: string | null
  dueAt: number | null
  status: string
}

export interface TodaySummary {
  nowTs: number
  dateLabel: string
  calendarConnected: boolean
  events: TodayEventItem[]
  todos: TodayTodoItem[]
}

export function getTodaySummary(api: ProDbApi, now = new Date()): TodaySummary {
  const db = api.getDB()
  const nowTs = now.getTime()
  const nowSec = Math.floor(nowTs / 1000)
  const dayStartSec = Math.floor(
    new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime() / 1000
  )
  const horizonEndSec = dayStartSec + 48 * 3600
  const dateLabel = now.toLocaleString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  })

  const calendarConnected = getIcsCalendarUrl(api) !== null
  const events = db
    .prepare(
      `SELECT id, title, start_ts AS startTs, end_ts AS endTs, location, source
       FROM calendar_events
       WHERE COALESCE(end_ts, start_ts) >= ? AND start_ts <= ?
       ORDER BY start_ts ASC
       LIMIT 10`
    )
    .all(nowSec, horizonEndSec) as TodayEventItem[]

  const todos = db
    .prepare(
      `SELECT id, text, due, due_at AS dueAt, status
       FROM action_items
       WHERE status IN ('open', 'suggested')
       ORDER BY due_at IS NULL ASC, due_at ASC, created_at DESC
       LIMIT 15`
    )
    .all() as TodayTodoItem[]

  return {
    nowTs,
    dateLabel,
    calendarConnected,
    events,
    todos
  }
}

export function formatTodayPromptNote(summary: TodaySummary): string {
  const lines = [`Today: ${summary.dateLabel}`]
  if (!summary.calendarConnected && summary.events.length === 0) {
    lines.push('Calendar: not connected (no ICS calendar link configured).')
  } else if (summary.events.length === 0) {
    lines.push('Calendar: no upcoming events in the next 48 hours.')
  } else {
    const formatted = summary.events.map((event) => {
      const start = new Date(event.startTs * 1000).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit'
      })
      const loc = event.location ? ` (${event.location})` : ''
      return `- ${start}: ${event.title}${loc}`
    })
    lines.push(`Upcoming events:\n${formatted.join('\n')}`)
  }

  if (summary.todos.length === 0) {
    lines.push('Open to-dos: none.')
  } else {
    const formattedTodos = summary.todos.map((todo) => {
      const dueLabel = todo.due ? ` [due ${todo.due}]` : ''
      return `- [#${todo.id}] ${todo.text}${dueLabel}`
    })
    lines.push(`Open to-dos:\n${formattedTodos.join('\n')}`)
  }

  return lines.join('\n')
}
