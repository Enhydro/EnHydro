import type { ComponentPropsWithoutRef, ReactElement, ReactNode } from 'react'
export default function AiArtifact(
  props: Omit<ComponentPropsWithoutRef<'div'>, 'title'> & {
    title?: ReactNode
    preview?: ReactNode
    code?: string
    copyText?: string
  }
): ReactElement
