import { canonicalSharedFileMetadataJson, createSharedFileDescriptor } from './transfer/shared-file'
import type { SharedFileDescriptor } from './transfer/shared-file'
import type { ChatHome } from './generated-image'

export interface GeneratedVideoMetadata {
  prompt: string
  negativePrompt?: string
  steps: number
  guidance: number
  seed: number
  modelId: string
  fps: number
  frames: number
}

export interface GeneratedVideoFacts {
  syncId: string
  name: string
  fileSize: number
  createdAt: string | number
  conversationId?: string
  width: number
  height: number
  durationSeconds: number
  metadata: GeneratedVideoMetadata
}

export function generatedVideoMetadataJson(value: GeneratedVideoMetadata): string {
  return canonicalSharedFileMetadataJson(value)
}

export function readGeneratedVideoMetadata(json: string | undefined): GeneratedVideoMetadata | undefined {
  if (!json) return undefined
  try {
    const value = JSON.parse(json) as Record<string, unknown>
    if (typeof value.prompt !== 'string' || typeof value.modelId !== 'string') return undefined
    if (typeof value.steps !== 'number' || typeof value.guidance !== 'number' ||
        typeof value.seed !== 'number' || typeof value.fps !== 'number' ||
        typeof value.frames !== 'number') return undefined
    return {
      prompt: value.prompt,
      modelId: value.modelId,
      steps: value.steps,
      guidance: value.guidance,
      seed: value.seed,
      fps: value.fps,
      frames: value.frames,
      ...(typeof value.negativePrompt === 'string' ? { negativePrompt: value.negativePrompt } : {})
    }
  } catch {
    return undefined
  }
}

export function describeGeneratedVideo(facts: GeneratedVideoFacts, shownIn?: ChatHome): SharedFileDescriptor | null {
  return createSharedFileDescriptor({
    syncId: facts.syncId,
    kind: 'generated_media',
    name: facts.name,
    mimeType: 'video/mp4',
    fileSize: facts.fileSize,
    createdAt: facts.createdAt,
    ...(shownIn?.conversationId || facts.conversationId
      ? { conversationId: shownIn?.conversationId ?? facts.conversationId }
      : {}),
    ...(shownIn ? { messageId: shownIn.messageId } : {}),
    width: facts.width,
    height: facts.height,
    durationSeconds: facts.durationSeconds,
    metadataJson: generatedVideoMetadataJson(facts.metadata)
  })
}

/** A synced generated-media file is a video when its type says so, or its name when untyped. */
export function isGeneratedVideoFile(file: { mimeType?: string | null; path?: string | null }): boolean {
  if (file.mimeType) return file.mimeType.startsWith('video/')
  return /\.mp4$/i.test(file.path ?? '')
}

