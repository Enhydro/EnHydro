import type { ComponentPropsWithoutRef, ReactElement, ReactNode } from 'react'
export default function ElasticSlider(
  props: Omit<
    ComponentPropsWithoutRef<'input'>,
    'value' | 'defaultValue' | 'min' | 'max' | 'onChange' | 'type'
  > & {
    value?: number
    defaultValue?: number
    min?: number
    max?: number
    startingValue?: number
    maxValue?: number
    isStepped?: boolean
    stepSize?: number
    onChange?: (value: number) => void
    onValueChange?: (value: number) => void
    formatValue?: (value: number) => ReactNode
    leftIcon?: ReactNode
    rightIcon?: ReactNode
  }
): ReactElement
