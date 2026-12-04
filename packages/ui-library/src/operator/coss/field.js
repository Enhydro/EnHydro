import { Field as Base } from '@base-ui/react/field'
import { part } from '../../internal/part.js'

export const Field = part(Base.Root, 'field', 'ogad-field')
export const FieldError = part(Base.Error, 'field-error', 'ogad-field-error')
