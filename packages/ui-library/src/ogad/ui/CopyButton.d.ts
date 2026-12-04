import type { ComponentPropsWithoutRef, ReactElement } from 'react'
export type CopyButtonProps = Omit<ComponentPropsWithoutRef<'button'>, 'onCopy' | 'value'> & {
  text?: string
  value?: string
  /** The accessible name and tooltip. */
  label?: string
  /** Called after the text reached the clipboard. */
  onCopy?: (text: string) => void
}
export declare function CopyButton(props: CopyButtonProps): ReactElement
export default CopyButton
