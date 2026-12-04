import { useSyncExternalStore } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

function subscribe(listener) {
  const query = globalThis.matchMedia?.(QUERY)
  query?.addEventListener?.('change', listener)
  return () => query?.removeEventListener?.('change', listener)
}

export function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => Boolean(globalThis.matchMedia?.(QUERY)?.matches),
    () => false
  )
}
