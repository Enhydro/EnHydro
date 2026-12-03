// Quantizations of one model are one model to the user: one card, with the quantization picked from
// a list. Each option keeps its own catalog id (installs and selections are saved per id); this module
// only decides how they are grouped and which option stands for the group.

import type { ModelEntry } from './types'

/** The id every quantization of a model shares: the full model's id. */
export function quantFamilyId(model: Pick<ModelEntry, 'id' | 'quantOf'>): string {
  return model.quantOf ?? model.id
}

/** Every quantization of `model` in `catalog`, the full model first, then in catalog order. */
export function quantOptions<T extends Pick<ModelEntry, 'id' | 'quantOf'>>(
  model: Pick<ModelEntry, 'id' | 'quantOf'>,
  catalog: readonly T[]
): T[] {
  const family = quantFamilyId(model)
  const members = catalog.filter((entry) => quantFamilyId(entry) === family)
  return [
    ...members.filter((entry) => entry.id === family),
    ...members.filter((entry) => entry.id !== family)
  ]
}

export type CollapsedModel<T> = T & {
  /** Every quantization of this model, including this one. One entry means nothing to choose. */
  quantOptions: T[]
}

/**
 * One entry per model, in the order of `sorted`. The group is shown as its first option in `sorted`
 * (callers sort active, then installed, then recommended first), unless `prefer` names another, for
 * example the option that is downloading. Options come from `catalog`, so a filter that hid one
 * option still leaves it in the list to pick.
 */
export function collapseQuantizations<T extends Pick<ModelEntry, 'id' | 'quantOf'>>(
  sorted: readonly T[],
  catalog: readonly T[],
  prefer?: (option: T) => boolean
): CollapsedModel<T>[] {
  const order: string[] = []
  const shown = new Map<string, T[]>()
  for (const entry of sorted) {
    const family = quantFamilyId(entry)
    if (!shown.has(family)) {
      shown.set(family, [])
      order.push(family)
    }
    shown.get(family)!.push(entry)
  }
  return order.map((family) => {
    const candidates = shown.get(family)!
    const face = (prefer && candidates.find(prefer)) ?? candidates[0]!
    const options = quantOptions(face, catalog)
    return { ...face, quantOptions: options.length > 0 ? options : [face] }
  })
}
