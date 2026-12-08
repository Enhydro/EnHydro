import { Select } from '@base-ui/react/select'
import { CaretDownIcon, CheckIcon, type Icon } from '@phosphor-icons/react'

export interface GodModeOption<Value extends string> {
  readonly value: Value
  readonly label: string
  readonly description: string
  readonly icon: Icon
}

export function GodModeSelect<Value extends string>({
  label,
  current,
  currentIcon: CurrentIcon,
  options,
  value,
  disabled,
  onPick
}: {
  readonly label: string
  readonly current: string
  readonly currentIcon: Icon
  readonly options: readonly GodModeOption<Value>[]
  readonly value: Value | null
  readonly disabled: boolean
  readonly onPick: (value: Value) => void
}): React.JSX.Element {
  return (
    <Select.Root<Value>
      value={value}
      disabled={disabled}
      modal={false}
      onValueChange={(next) => {
        if (next !== null && next !== value) onPick(next)
      }}
    >
      <Select.Trigger
        className="god-choice-trigger"
        aria-label={`${label}: ${current}`}
        title={`Choose ${label.toLowerCase()}`}
      >
        <CurrentIcon size={17} weight="duotone" className="god-choice-symbol" aria-hidden="true" />
        <span className="god-choice-label" aria-hidden="true">
          {label}
        </span>
        <span className="god-choice-current">{current}</span>
        <Select.Icon className="god-choice-arrow" aria-hidden="true">
          <CaretDownIcon size={12} />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner
          className="god-choice-positioner"
          align="start"
          sideOffset={6}
          alignItemWithTrigger={false}
        >
          <Select.Popup className="god-choice-menu">
            <Select.List aria-label={`Choose ${label.toLowerCase()}`}>
              {options.map(({ value: option, label: name, description, icon: Mark }) => (
                <Select.Item key={option} value={option} label={name} className="god-choice-option">
                  <Mark size={18} weight="duotone" aria-hidden="true" />
                  <span className="god-choice-details">
                    <Select.ItemText>{name}</Select.ItemText>
                    <small>{description}</small>
                  </span>
                  <Select.ItemIndicator aria-hidden="true">
                    <CheckIcon size={15} />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  )
}
