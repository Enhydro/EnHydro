import { versionContent } from '../../../../shared/chat-versions'
import {
  isPromptEnhancementReasoningLabel,
  isPromptEnhancementStatus,
  isSupportingChatContext
} from '@offgrid/sync'
import { splitCitations } from '@offgrid/rag/documents'
import { toSpeakableText } from '@renderer/lib/speakable'
import { runningToolLabel } from '@renderer/lib/tool-display'
import type { ImageGenerationJobContract } from '../../../../shared/image-generation-contract'
import type { AskBlock, ChatMessage, ImageProgress, RagContext } from './types'
import type { ChatVoicePhase } from '../use-chat-voice-turns'
import type { TaskSession } from '@renderer/lib/task-session-store'

export const NEW_CHAT = '__new__'
export const EMPTY_MSGS: ChatMessage[] = []
export const OPEN_CHAT_TABS_KEY = 'offgrid:chat:open-tabs'
export const ACTIVE_CHAT_TAB_KEY = 'offgrid:chat:active-tab'

const ARTIFACT_FENCE_TAGS = ['html', 'svg', 'mermaid', 'jsx', 'tsx', 'react', 'image'] as const
const UNCLOSED_ARTIFACT_FENCE_TAGS = ['html', 'svg', 'mermaid', 'jsx', 'tsx', 'react'] as const

function matchFenceHeader(content: string, fenceStart: number, tags: readonly string[]): number {
  const lower = content.slice(fenceStart + 3, fenceStart + 20).toLowerCase()
  const matchedTag = tags.find((tag) => lower.startsWith(tag))
  if (!matchedTag) return -1
  let pos = fenceStart + 3 + matchedTag.length
  let sawNewline = false
  while (pos < content.length && /\s/.test(content[pos]!)) {
    if (content[pos] === '\n') sawNewline = true
    pos += 1
  }
  if (!sawNewline) return -1
  // Backtrack to just after the last newline in the whitespace run, matching `\s*\n`.
  while (pos > 0 && content[pos - 1] !== '\n') {
    pos -= 1
  }
  return pos
}

function findAskFence(content: string): { start: number; end: number; body: string } | null {
  let cursor = 0
  while (cursor < content.length) {
    const start = content.indexOf('```', cursor)
    if (start === -1) return null
    const bodyStart = matchFenceHeader(content, start, ['ask'])
    if (bodyStart !== -1) {
      const close = content.indexOf('```', bodyStart)
      if (close !== -1) {
        return { start, end: close + 3, body: content.slice(bodyStart, close) }
      }
    }
    cursor = start + 3
  }
  return null
}

function stripAskFence(content: string): string {
  const match = findAskFence(content)
  return match ? `${content.slice(0, match.start)}${content.slice(match.end)}` : content
}

function stripArtifactFences(
  content: string,
  tags: readonly string[],
  stripUnclosed = false
): string {
  let result = ''
  let cursor = 0
  while (cursor < content.length) {
    const start = content.indexOf('```', cursor)
    if (start === -1) {
      result += content.slice(cursor)
      break
    }
    const bodyStart = matchFenceHeader(content, start, tags)
    if (bodyStart === -1) {
      result += content.slice(cursor, start + 3)
      cursor = start + 3
      continue
    }
    const close = content.indexOf('```', bodyStart)
    if (close === -1) {
      if (stripUnclosed) {
        result += content.slice(cursor, start)
        break
      }
      result += content.slice(cursor, start + 3)
      cursor = start + 3
      continue
    }
    result += content.slice(cursor, start)
    cursor = close + 3
  }
  return result
}

function stripUnfencedHtmlDocument(content: string): string {
  let lineStart = 0
  while (lineStart <= content.length) {
    let pos = lineStart
    while (pos < content.length && /\s/.test(content[pos]!)) {
      pos += 1
    }
    const restLower = content.slice(pos, pos + 15).toLowerCase()
    const isHtmlDoc =
      restLower.startsWith('<!doctype html') ||
      (restLower.startsWith('<html') &&
        (pos + 5 === content.length || /[\s>]/.test(content[pos + 5]!)))
    if (isHtmlDoc) {
      return content.slice(0, lineStart > 0 ? lineStart - 1 : 0)
    }
    const nextNewline = content.indexOf('\n', lineStart)
    if (nextNewline === -1) break
    lineStart = nextNewline + 1
  }
  return content
}
export const IMAGE_MESSAGE_COLUMN_WIDTH = 'w-full max-w-2xl'

export function imageProgressLabel(
  stage: ImageGenerationJobContract['stage'],
  progress: ImageProgress | null
): string {
  if (stage === 'enhancing') return 'Preparing image…'
  if (stage === 'preparing') return 'Preparing image…'
  if (!progress) return stage === 'decoding' ? 'Decoding image…' : 'Generating image…'
  if (progress.phase !== 'decoding' && progress.step >= progress.total) {
    return 'Finalizing image…'
  }
  const phase = progress.phase === 'decoding' ? 'Decoding' : 'Step'
  return progress.phase === 'decoding'
    ? `${phase} ${progress.step} of ${progress.total}`
    : `Generating image · ${phase} ${progress.step} of ${progress.total}`
}

export function noticeText(content: string): string {
  return content.replace(/^_([\s\S]*)_$/, '$1').trim()
}

export function isPromptEnhancementMessage(message: ChatMessage): boolean {
  return (
    message.role === 'assistant' &&
    !message.image &&
    !message.reasoning?.trim() &&
    !message.toolCalls?.length &&
    isPromptEnhancementStatus(message.content)
  )
}

export function parseAsk(content: string): AskBlock | null {
  const match = findAskFence(content)
  if (!match) return null
  try {
    const parsed = JSON.parse(match.body.trim())
    if (
      parsed &&
      typeof parsed.question === 'string' &&
      Array.isArray(parsed.options) &&
      parsed.options.length
    ) {
      return {
        question: parsed.question,
        options: parsed.options.map(String),
        multiSelect: Boolean(parsed.multiSelect)
      }
    }
  } catch {
    /* not a valid ask block */
  }
  return null
}

/** Each `[S#]` tag (grouped tags too) replaced, read the way the shared engine reads them. */
function mapCitations(text: string, citation: (index: number) => string): string {
  return splitCitations(text)
    .map((segment) => (segment.kind === 'citation' ? citation(segment.index) : segment.text))
    .join('')
}

export function messageToSpeakable(raw: string): string {
  const withoutAsk = stripAskFence(raw || '')
  const withoutArtifacts = stripArtifactFences(withoutAsk, ARTIFACT_FENCE_TAGS)
  return toSpeakableText(mapCitations(withoutArtifacts, () => '').trim())
}

export function activityLabel(activity?: {
  kind: string
  counts?: Record<string, number>
  name?: string
  label?: string
}): string {
  if (!activity) return ''
  if (activity.kind === 'restarting_model') return 'Restarting the model…'
  if (activity.kind === 'waiting') return ''
  if (activity.kind === 'planning') return 'Planning next action…'
  if (activity.kind === 'preparing_tool_calls')
    return activity.name === 'generate_image' ? 'Preparing image requests…' : 'Preparing actions…'
  if (activity.kind === 'running_tool') return runningToolLabel(activity.name)
  if (activity.kind === 'reading')
    return `Reading the page${(activity.counts?.urls ?? 0) > 1 ? 's' : ''}…`
  if (activity.kind === 'documents') return activity.label || 'Reading documents…'
  if (activity.kind === 'waiting_server') return activity.label || 'Waiting for the model server…'
  if (activity.kind === 'searching') return 'Searching your memory…'
  if (activity.kind === 'memory') {
    const counts = activity.counts || {}
    const total = (counts.summaries || 0) + (counts.entities || 0) + (counts.unified || 0)
    return `Searched your memory — ${total} result${total === 1 ? '' : 's'}`
  }
  if (activity.kind === 'project') {
    const counts = activity.counts || {}
    return `Searched project — ${counts.sources || 0} sources · ${counts.projectChats || 0} chats`
  }
  return 'Working…'
}

export function isSupportingMessage(message: ChatMessage): boolean {
  return isSupportingChatContext({
    answer: message.content,
    reasoning: message.reasoning,
    reasoningLabel: message.reasoningLabel
  })
}

export function selectedMessageContent(message: ChatMessage): string {
  if (message.streaming || !message.variants || message.variantIndex == null) return message.content
  return versionContent(message.variants[message.variantIndex], message.content)
}

/** The reply's prose once its artifact code moved into the artifact card. */
export function withoutArtifactFences(content: string): string {
  const withoutClosed = stripArtifactFences(content, ARTIFACT_FENCE_TAGS)
  const withoutUnclosed = stripArtifactFences(withoutClosed, UNCLOSED_ARTIFACT_FENCE_TAGS, true)
  return stripUnfencedHtmlDocument(withoutUnclosed)
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function renderedMessageContent(message: ChatMessage): string {
  const selected = selectedMessageContent(message)
  if (message.role !== 'assistant') return selected
  // Keep saved history intact while presenting old native video failures clearly.
  if (/^Error invoking remote method 'videogen:generate':/.test(selected)) {
    return videoGenerationErrorContent(selected)
  }
  return mapCitations(
    stripAskFence(selected),
    (index) => `[S${index}](cite:${index})`
  ).trim()
}

export function standardMessageRowClass(message: ChatMessage): string {
  const margin = isSupportingMessage(message) ? 'my-1' : 'my-4'
  const alignment = message.role === 'user' ? 'items-end' : 'items-start'
  return `${margin} flex flex-col ${alignment}`
}

export function standardMessageBubbleClass(message: ChatMessage, editing: boolean): string {
  const emptyAssistant =
    message.role === 'assistant' &&
    !message.content.trim() &&
    !message.image &&
    !message.imageMemoryRetry
  if (emptyAssistant) return 'hidden'
  const width =
    editing || message.image || message.attachments?.length
      ? IMAGE_MESSAGE_COLUMN_WIDTH
      : 'max-w-full'
  if (message.context?.taskGuidance) {
    return `rounded-md border border-green-500/50 bg-green-500/5 px-3.5 py-2.5 text-sm leading-relaxed text-foreground ${width}`
  }
  if (message.role === 'user' && width === 'max-w-full') {
    // The preview's user turn: a soft rounded surface, so the two voices read apart at a glance.
    return `rounded-2xl bg-foreground/[0.06] px-4 py-2.5 text-sm leading-relaxed ${width} text-neutral-100`
  }
  return `py-1 text-[16px] leading-7 text-foreground ${width}`
}

/**
 * The same bubble as standardMessageBubbleClass, written for the library's MessageContent inside a
 * Message. MessageContent styles a user turn through `group-[.is-user]:` (it outranks a plain
 * utility), so the user-turn surface is restated in that variant; the block/overflow overrides
 * keep the bubble's inner flow as it was.
 */
export function messageContentClass(message: ChatMessage, editing: boolean): string {
  const bubble = standardMessageBubbleClass(message, editing)
  if (bubble === 'hidden') return 'hidden'
  const flow = 'block min-w-0 gap-0 overflow-visible group-[.is-assistant]:text-foreground'
  if (message.role !== 'user') return `${flow} ${bubble}`
  // Attachments ride inside the same bubble as the words; only an editor or a picture is wide.
  const wide = Boolean(editing || message.image)
  if (message.context?.taskGuidance) {
    return `${flow} ${bubble} group-[.is-user]:rounded-md group-[.is-user]:bg-green-500/5 group-[.is-user]:px-3.5 group-[.is-user]:py-2.5 group-[.is-user]:text-foreground`
  }
  if (!wide) {
    return `${flow} ${bubble} group-[.is-user]:rounded-2xl group-[.is-user]:bg-foreground/[0.06] group-[.is-user]:px-4 group-[.is-user]:py-2.5 group-[.is-user]:text-neutral-100`
  }
  return `${flow} ${bubble} group-[.is-user]:rounded-none group-[.is-user]:bg-transparent group-[.is-user]:px-0 group-[.is-user]:py-1 group-[.is-user]:text-neutral-100`
}

export function assistantWorkIsSettled(message: ChatMessage): boolean {
  return Boolean(
    !message.streaming && (message.content.trim() || message.image || message.attachments?.length)
  )
}

export function contextResultCount(context: RagContext): number {
  return (
    (context.sources?.length ?? 0) +
    (context.summaries?.length ?? 0) +
    (context.entities?.length ?? 0) +
    (context.unified?.length ?? 0)
  )
}

export { generationErrorContent } from '../../../../shared/chat-generation-error'

/** Native video diagnostics stay in the app log, not in the chat answer. */
export function videoGenerationErrorContent(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? '')
  if (/extends beyond.*model file|new_sd_ctx_t failed|loading diffusion model.*failed/i.test(raw)) {
    return 'The video model could not load. In Models, choose another video model or download its files again. Technical details are in the app log.'
  }
  if (/already generating/i.test(raw)) {
    return 'A video is still running or stopping. Wait for it to stop, then try again.'
  }
  if (/not enough|memory limit|out of memory/i.test(raw)) {
    return 'There is not enough free memory for this video. Use a smaller video model or reduce the video size in Video options.'
  }
  if (/engine.*not found|encoder.*not found|encoder.*does not support/i.test(raw)) {
    return 'The video engine or encoder is unavailable. Update EnHydro Desktop, then try again. Technical details are in the app log.'
  }
  if (/select.*video model|download a complete video model pack/i.test(raw)) {
    return 'Choose a complete video model in Models, then try again.'
  }
  return 'Video generation failed. Check the selected video model, then try again. Technical details are in the app log.'
}

export function nextVoicePlaybackOwner(
  current: string | null,
  messageId: string,
  active: boolean
): string | null {
  if (active) return messageId
  return current === messageId ? null : current
}

export function textRecordingButtonLabel(phase: ChatVoicePhase): string {
  if (phase === 'transcribing') return 'Cancel transcription'
  if (phase !== 'idle') return 'Stop recording'
  return 'Record voice'
}

export function textRecordingTooltip(phase: ChatVoicePhase, transcriptionLabel: string): string {
  if (phase === 'transcribing') {
    return `Transcribing with ${transcriptionLabel} - click to cancel`
  }
  if (phase !== 'idle') return 'Stop recording'
  return 'Record voice'
}

export function stopFailureMessage(kind: TaskSession['kind']): string {
  return `${kind === 'web_use' ? 'Web Use' : 'Computer Use'} could not be stopped on this device.`
}

export function readActiveConversationId(key = ACTIVE_CHAT_TAB_KEY): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

export function readOpenChatTabs(key = OPEN_CHAT_TABS_KEY): string[] {
  try {
    const saved = JSON.parse(window.localStorage.getItem(key) ?? '[]') as unknown
    return Array.isArray(saved)
      ? saved.filter((value): value is string => typeof value === 'string')
      : []
  } catch {
    return []
  }
}

export function findDurableWorkMessageId(messages: readonly ChatMessage[]): string | undefined {
  let currentTurnStart = 0
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index]?.role === 'user') {
      currentTurnStart = index + 1
      break
    }
  }
  return [...messages.slice(currentTurnStart)]
    .reverse()
    .find(
      (message) =>
        message.role === 'assistant' &&
        !isPromptEnhancementMessage(message) &&
        !isPromptEnhancementReasoningLabel(message.reasoningLabel) &&
        Boolean(message.toolCalls?.length || message.timeline?.length || message.reasoning?.trim())
    )?.id
}

export function preferredImageModel(models: readonly string[]): string {
  const usable = models.filter((model) => !/coreml/i.test(model))
  return (
    usable.find((model) => /dreamshaper/i.test(model)) ||
    usable.find((model) => /lightning|turbo/i.test(model)) ||
    usable.find((model) => /z[-_]?image/i.test(model)) ||
    usable.find((model) => /sdxl|xl/i.test(model)) ||
    usable[0] ||
    models[0] ||
    ''
  )
}
