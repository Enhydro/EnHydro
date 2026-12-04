import type { Transition } from 'motion/react'
import type { ReactElement } from 'react'
export declare function AnimatedBackground(props: {
  /** Elements carrying a `data-id`. */
  children?: ReactElement | ReactElement[]
  className?: string
  transition?: Transition
  enableHover?: boolean
  defaultValue?: string
}): ReactElement
