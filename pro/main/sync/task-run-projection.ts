/**
 * Portable `task_run` projection of a local task: the durable history row plus a small, latest
 * live frame. Only the execution device builds it; peers render it read-only.
 */
import fs from 'node:fs/promises'
import sharp from 'sharp'
import {
  MAX_SYNCED_TASK_FRAME_BYTES,
  MAX_SYNCED_TASK_PROGRESS_ENTRIES,
  type SyncedTaskCursor,
  type SyncedTaskFrame,
  type SyncedTaskRun
} from '@offgrid/sync'
import { getTaskExecutionDevice, getTaskRun } from '@offgrid/core/main/tasks/task-history'
import type { TaskRunSnapshot } from '@offgrid/core/main/tasks/task-history-store'

const FRAME_WIDTH = 960
const FRAME_HEIGHT = 960
const JPEG_QUALITIES = [72, 55, 40, 28]
const TERMINAL = new Set(['done', 'failed', 'stopped'])

interface FrameProjection {
  sourceKey: string
  frame: SyncedTaskFrame
  cursor?: SyncedTaskCursor
}

const frames = new Map<string, FrameProjection>()
/** Latest requested source per task, so a slow older encode cannot replace a newer one. */
const requested = new Map<string, string>()
let generation = 0

const bounded = (value: string, max: number): string => value.slice(0, max)

export function syncedTaskRunFromSnapshot(task: TaskRunSnapshot): SyncedTaskRun {
  const device = task.executionDeviceId
    ? { id: task.executionDeviceId, name: task.executionDeviceName || task.executionDeviceId }
    : { ...getTaskExecutionDevice() }
  const startedAt = task.startedAt
  const updatedAt = Math.max(task.updatedAt, startedAt)
  const terminal = TERMINAL.has(task.status)
  const cached = terminal ? undefined : frames.get(task.taskId)
  const firstStep = Math.max(0, task.steps.length - MAX_SYNCED_TASK_PROGRESS_ENTRIES)
  return {
    version: 1,
    taskId: task.taskId,
    // A task started on this device has no remote launch: it is its own launch.
    launchId: task.launchId ?? task.taskId,
    requestingDeviceId: task.requestingDeviceId ?? device.id,
    conversationId: task.journeyId,
    kind: task.kind,
    executionDevice: device,
    title: bounded(task.title, 2_000),
    status: task.status,
    progress: task.steps
      .slice(firstStep)
      .map((label, index) => ({
        sequence: firstStep + index + 1,
        label: bounded(label, 512),
        at: updatedAt
      }))
      .filter((entry) => entry.label.trim()),
    startedAt,
    updatedAt,
    ...(task.finishedAt !== undefined
      ? { finishedAt: Math.min(Math.max(task.finishedAt, startedAt), updatedAt) }
      : {}),
    ...(task.phase ? { phase: task.phase } : {}),
    ...(task.currentStep && task.currentStep > 0 ? { currentStep: task.currentStep } : {}),
    ...(task.currentAction?.trim() ? { currentAction: bounded(task.currentAction, 2_000) } : {}),
    ...(task.summary?.trim() ? { summary: bounded(task.summary, 8_000) } : {}),
    ...(cached ? { frame: cached.frame } : {}),
    ...(cached?.cursor ? { cursor: cached.cursor } : {})
  }
}

/** Where the latest recorded action pointed, as fractions of its screenshot. */
function pointerEvidence(task: TaskRunSnapshot): { x: number; y: number } | undefined {
  const detail = task.stepDetails?.at(-1)
  const shot = detail?.screenshot
  if (!detail?.mappedAction || !shot) return undefined
  const inference = detail.actionCoordinateSpace === 'inference'
  const width = inference ? shot.inferenceWidth : shot.originalWidth
  const height = inference ? shot.inferenceHeight : shot.originalHeight
  if (!width || !height) return undefined
  try {
    const point = (JSON.parse(detail.mappedAction) as { point?: { x?: unknown; y?: unknown } })
      .point
    if (typeof point?.x !== 'number' || typeof point.y !== 'number') return undefined
    const x = point.x / width
    const y = point.y / height
    return x >= 0 && x <= 1 && y >= 0 && y <= 1 ? { x, y } : undefined
  } catch {
    return undefined
  }
}

async function encodeFrame(
  source: string
): Promise<Omit<SyncedTaskFrame, 'sequence' | 'capturedAt'> | undefined> {
  for (const quality of JPEG_QUALITIES) {
    const { data, info } = await sharp(source)
      .resize({
        width: FRAME_WIDTH,
        height: FRAME_HEIGHT,
        fit: 'inside',
        withoutEnlargement: true
      })
      .flatten({ background: '#000000' })
      .jpeg({ quality })
      .toBuffer({ resolveWithObject: true })
    if (data.byteLength <= MAX_SYNCED_TASK_FRAME_BYTES) {
      return {
        mimeType: 'image/jpeg',
        payloadBase64: data.toString('base64'),
        width: info.width,
        height: info.height
      }
    }
  }
  return undefined
}

async function projectFrame(
  taskId: string,
  publish: (fields: Record<string, unknown>) => void
): Promise<void> {
  const task = getTaskRun(taskId)
  const source = task?.screenshotPath
  if (!task || !source || TERMINAL.has(task.status)) return
  // A path recorded by another device means nothing on this one.
  if (task.screenshotDeviceId && task.screenshotDeviceId !== getTaskExecutionDevice().id) return
  const stat = await fs.stat(source)
  const pointer = pointerEvidence(task)
  const sourceKey = JSON.stringify([source, stat.mtimeMs, stat.size, pointer])
  if (requested.get(taskId) === sourceKey) return
  requested.set(taskId, sourceKey)
  const startedGeneration = generation
  const encoded = await encodeFrame(source)
  const current = getTaskRun(taskId)
  if (
    !encoded ||
    !current ||
    TERMINAL.has(current.status) ||
    startedGeneration !== generation ||
    requested.get(taskId) !== sourceKey
  ) {
    return
  }
  frames.set(taskId, {
    sourceKey,
    frame: {
      ...encoded,
      sequence: (frames.get(taskId)?.frame.sequence ?? 0) + 1,
      capturedAt: Math.round(stat.mtimeMs)
    },
    ...(pointer
      ? {
          cursor: {
            x: Math.round(pointer.x * encoded.width),
            y: Math.round(pointer.y * encoded.height)
          }
        }
      : {})
  })
  publish({ ...syncedTaskRunFromSnapshot(current) })
}

/** Encode the task's current screenshot, if it changed, and publish the projection with it. */
export function observeTaskRunFrame(
  taskId: string,
  publish: (fields: Record<string, unknown>) => void
): void {
  void projectFrame(taskId, publish).catch((error) => {
    requested.delete(taskId)
    console.warn('[sync] task frame could not be projected', error)
  })
}

/** Release the frame of an ended task. */
export function evictTerminalTaskRunFrame(taskId: string): boolean {
  const task = getTaskRun(taskId)
  if (!task || !TERMINAL.has(task.status)) return false
  requested.delete(taskId)
  return frames.delete(taskId)
}

export function disposeTaskRunFrameProjection(): void {
  generation += 1
  frames.clear()
  requested.clear()
}
