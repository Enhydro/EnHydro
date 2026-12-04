import { Collapsible as Base } from 'radix-ui'
import { part } from '../../internal/part.js'

export const Collapsible = part(Base.Root, 'collapsible')
export const CollapsibleTrigger = part(Base.Trigger, 'collapsible-trigger')
export const CollapsibleContent = part(Base.Content, 'collapsible-panel')
