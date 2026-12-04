// Scribe grammar utility process worker.
// Runs on-device rule + spelling checks off the main Electron thread.

import { createChecker, splitParagraphs } from '@offgrid/writing'

interface GrammarRequest {
  id: string
  text: string
  mode?: 'check' | 'paragraphs'
}

const checker = createChecker({ mode: 'review' })

const parentPort = (
  process as unknown as {
    parentPort?: {
      on(event: 'message', listener: (event: unknown) => void): void
      postMessage(message: unknown): void
    }
  }
).parentPort

async function handleRequest(request: GrammarRequest): Promise<void> {
  try {
    await checker.ready()
    if (request.mode === 'paragraphs') {
      const paragraphs = splitParagraphs(request.text)
      parentPort?.postMessage({ id: request.id, ok: true, paragraphs })
      return
    }
    const issues = checker.check(request.text)
    parentPort?.postMessage({ id: request.id, ok: true, issues })
  } catch (error) {
    parentPort?.postMessage({
      id: request.id,
      ok: false,
      error: error instanceof Error ? error.message : String(error)
    })
  }
}

if (parentPort) {
  parentPort.on('message', (event) => {
    const data = event && typeof event === 'object' && 'data' in event ? event.data : undefined
    if (
      !data ||
      typeof data !== 'object' ||
      !('id' in data) ||
      typeof data.id !== 'string' ||
      !('text' in data) ||
      typeof data.text !== 'string'
    ) {
      return
    }
    const mode = 'mode' in data && data.mode === 'paragraphs' ? 'paragraphs' : 'check'
    void handleRequest({ id: data.id, text: data.text, mode })
  })
}
