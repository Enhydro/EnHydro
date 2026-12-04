import type { ComponentPropsWithoutRef, ElementType, ReactElement } from 'react'
export declare function TextEffect(
  props: ComponentPropsWithoutRef<'span'> & {
    as?: ElementType
    preset?: 'fade' | 'fade-in-blur'
    per?: 'word' | 'char'
  }
): ReactElement
