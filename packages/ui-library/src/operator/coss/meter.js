import { Meter as Base } from '@base-ui/react/meter'
import { part } from '../../internal/part.js'

export const Meter = part(Base.Root, 'meter', 'ogad-meter')
export const MeterTrack = part(Base.Track, 'meter-track', 'ogad-meter-track')
export const MeterIndicator = part(Base.Indicator, 'meter-indicator', 'ogad-meter-indicator')
