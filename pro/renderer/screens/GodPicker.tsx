import {
  BirdIcon,
  HammerIcon,
  LightningIcon,
  PaperPlaneTiltIcon,
  PlantIcon,
  SunIcon,
  SwordIcon,
  TargetIcon,
  UserCircleIcon,
  type Icon
} from '@phosphor-icons/react'
import { GOD_IDS, GODS, godByName, type GodId } from '../../shared/gods'
import { GodModeSelect } from './GodModeSelect'

const ICONS: Record<GodId, Icon> = {
  ares: SwordIcon,
  athena: BirdIcon,
  apollo: SunIcon,
  hermes: PaperPlaneTiltIcon,
  hephaestus: HammerIcon,
  artemis: TargetIcon,
  demeter: PlantIcon,
  zeus: LightningIcon
}

const GOD_OPTIONS = GOD_IDS.map((id) => ({
  value: id,
  label: GODS[id].name,
  description: GODS[id].domain,
  icon: ICONS[id]
}))

export function GodPicker({
  companion,
  disabled,
  onPick
}: {
  readonly companion: string
  readonly disabled: boolean
  readonly onPick: (name: string) => void
}): React.JSX.Element {
  const chosen = godByName(companion)
  const value = GOD_IDS.find((id) => GODS[id] === chosen) ?? null
  return (
    <GodModeSelect
      label="Assistant"
      current={companion}
      currentIcon={value ? ICONS[value] : UserCircleIcon}
      options={GOD_OPTIONS}
      value={value}
      disabled={disabled}
      onPick={(id) => onPick(GODS[id].name)}
    />
  )
}
