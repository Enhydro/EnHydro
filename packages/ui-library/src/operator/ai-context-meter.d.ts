import type { ComponentPropsWithoutRef, ReactElement } from 'react'
export default function AiContextMeter(
  props: ComponentPropsWithoutRef<'button'> & {
    used?: number
    limit?: number
    breakdown?: { label: string; tokens: number }[]
  }
): ReactElement
