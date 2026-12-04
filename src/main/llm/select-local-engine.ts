import { nativeLadder, type NativeStep } from '../backend-facts'

/** Grounding, decision and chat share the native backend policy. */
export function selectLocalEngines(
  modality: 'grounding' | 'decision' | 'llm',
  preference?: 'cpu'
): Promise<NativeStep[]> {
  return nativeLadder(modality, undefined, preference)
}
