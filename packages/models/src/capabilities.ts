// The single, data-derived capability rule. A model's ability to read images is NOT
// a hand-typed flag (that drifts from reality — Gemma 4 E2B shipped mislabeled as
// text-only) but a fact about its files: a chat model can see iff it ships a vision
// projector (mmproj). Both the curated catalog and the Hugging Face resolver run every
// entry through here, so `kind` can never disagree with the files.

import type { ModelFile, ModelKind } from './types'
import { formatFileSize } from './quant'

/** True iff the file set includes a vision projector (mmproj). This is what actually
 *  gives a chat model image input at load time. */
export function hasVisionProjector(files: readonly Pick<ModelFile, 'role'>[]): boolean {
  return files.some((f) => f.role === 'mmproj')
}

/** Derive a model's kind from its files: a projector upgrades a chat model to vision.
 *  Non-chat kinds (image/voice/transcription) are returned unchanged — an mmproj is a
 *  chat/VLM concept and never reclassifies them. */
export function deriveKind(files: readonly ModelFile[], declared: ModelKind): ModelKind {
  if ((declared === 'text' || declared === 'vision') && hasVisionProjector(files)) {
    return 'vision'
  }
  return declared
}

/** What a model can do, as the pickers show it. Each one is read from data, never guessed from a
 *  name: files, catalog fields and tags here, and the chat template (tools, reasoning) where the
 *  host can read it. A capability we cannot prove is left off. */
export type ModelCapability = 'vision' | 'tools' | 'reasoning' | 'multilingual' | 'image_edit'

/** The order capabilities are shown in, and the words each one carries. */
export const MODEL_CAPABILITIES: readonly { id: ModelCapability; label: string }[] = [
  { id: 'vision', label: 'Sees images' },
  { id: 'tools', label: 'Calls tools' },
  { id: 'reasoning', label: 'Reasons step by step' },
  { id: 'multilingual', label: 'Many languages' },
  { id: 'image_edit', label: 'Image to image' }
]

/** The fields the rule reads. A catalog entry fits; so does an installed or remote row. */
export interface CapabilitySource {
  readonly kind: string
  readonly name?: string
  readonly sourceModelId?: string
  readonly files?: readonly Pick<ModelFile, 'role' | 'name'>[]
  readonly tags?: readonly string[]
  readonly imageModes?: readonly string[]
  readonly engine?: string
  /** Set by the host from the model's chat template. */
  readonly tools?: boolean
  /** Set by the host from the model's chat template (it exposes a thinking control). */
  readonly reasoning?: boolean
}

// Speech and transcription reach: a "Multilingual" or "English" tag says it outright; an English-only
// Whisper build is named `.en`; every other Whisper build is multilingual. Nothing else is assumed.
function isMultilingual(m: CapabilitySource): boolean {
  const tags = (m.tags ?? []).map((tag) => tag.toLowerCase())
  if (tags.includes('multilingual')) return true
  if (tags.includes('english')) return false
  if (m.kind !== 'transcription') return false
  const names = [m.sourceModelId, m.name, ...(m.files ?? []).map((file) => file.name)]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
  if (/\.en\b|english/.test(names)) return false
  return (m.engine ?? 'whisper') === 'whisper'
}

export function modelCapabilities(m: CapabilitySource): ModelCapability[] {
  const has: Record<ModelCapability, boolean> = {
    // Seeing is understanding an input image. An image generator may ship a projector too, but
    // what it offers is image-to-image, below.
    vision: m.kind !== 'image' && (m.kind === 'vision' || hasVisionProjector(m.files ?? [])),
    tools: m.tools === true,
    reasoning: m.reasoning === true,
    multilingual: isMultilingual(m),
    // Every image model does text-to-image, so only image-to-image tells two apart.
    image_edit: m.kind === 'image' && (m.imageModes ?? []).includes('img2img')
  }
  return MODEL_CAPABILITIES.map((capability) => capability.id).filter((id) => has[id])
}

/** A short size for a picker row: the parameter count when the catalog knows it, else the weight of
 *  the primary file. Null when neither is known. */
export function modelSizeLabel(m: {
  readonly params?: number
  readonly files?: readonly Pick<ModelFile, 'role' | 'sizeBytes'>[]
}): string | null {
  if (typeof m.params === 'number' && m.params > 0) return `${m.params}B`
  const primary = m.files?.find((file) => file.role === 'primary') ?? m.files?.[0]
  return primary?.sizeBytes ? formatFileSize(primary.sizeBytes) : null
}
