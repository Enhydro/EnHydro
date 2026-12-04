import { useCallback, useEffect, useRef, useState } from 'react'
import { boardApi, boardErrorMessage } from './boardApi'

interface QueryResult<T> {
  query: () => Promise<T>
  data: T | undefined
  error: string | null
}

export interface BoardQuery<T> {
  /** Undefined until the first answer for this query arrives. */
  data: T | undefined
  error: string | null
  reload: () => Promise<void>
}

/**
 * Runs `query`, and runs it again whenever the board reports a change to `watchedRunId`
 * (any run when null). `query` must be stable: a new one starts over.
 */
export function useBoardQuery<T>(
  query: () => Promise<T>,
  watchedRunId: string | null
): BoardQuery<T> {
  const [result, setResult] = useState<QueryResult<T> | null>(null)
  const requested = useRef(0)
  const applied = useRef(0)

  const reload = useCallback((): Promise<void> => {
    const request = ++requested.current
    const settle = (data: T | undefined, error: string | null): void => {
      // A slower, older answer must not replace a newer one.
      if (request < applied.current) return
      applied.current = request
      setResult((previous) => ({
        query,
        data: error !== null && previous?.query === query ? previous.data : data,
        error
      }))
    }
    return query().then(
      (data) => settle(data, null),
      (failure: unknown) => {
        console.error('[board] could not load', failure)
        settle(undefined, boardErrorMessage(failure))
      }
    )
  }, [query])

  useEffect(() => {
    const unsubscribe = boardApi.onChanged((runId) => {
      if (watchedRunId === null || runId === watchedRunId) void reload()
    })
    void reload()
    return unsubscribe
  }, [reload, watchedRunId])

  const current = result?.query === query ? result : null
  return { data: current?.data, error: current?.error ?? null, reload }
}
