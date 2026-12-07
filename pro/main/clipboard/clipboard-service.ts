import crypto from 'node:crypto'
import path from 'node:path'
import { BrowserWindow, clipboard, globalShortcut, nativeImage, screen } from 'electron'
import {
  ClipboardEngine,
  type ClipboardItem,
  type ClipboardItemDisplay,
  type ClipboardStore,
  type ContentType
} from '@offgrid/clipboard'
import { ElectronClipboardBridge } from '@offgrid/clipboard/electron'
import type { ProMainApi } from '@offgrid/core/main/bootstrap/loadProFeaturesMain'
import { ensureProCrmSchema, getProKv, setProKv } from '../crm/schema'
import { pasteIntoWindow } from '../desktop-paste'
import { redactImage, redactText } from '../security/privacy-guard'
import {
  detectClipboardKind,
  getSuggestedTransforms,
  runClipboardTransform,
  type ClipboardTransformId
} from './clipboard-transforms'

const CLIPBOARD_CHANGED_CHANNEL = 'clipboard:changed'
const CLIPBOARD_MONITORING_CHANGED_CHANNEL = 'clipboard:monitoring-changed'
const CLIPBOARD_MONITORING_KEY = 'clipboard:monitoring'
const MAX_STORED_ITEMS = 500

function makePreview(contentType: ContentType, textContent: string | null): string {
  if (contentType === 'image') return '[Image]'
  const trimmed = (textContent ?? '').replace(/\s+/g, ' ').trim()
  if (trimmed.length > 160) return `${trimmed.slice(0, 157)}…`
  return trimmed || (contentType === 'file' ? '[File]' : '')
}

function createSqliteClipboardStore(api: ProMainApi): ClipboardStore & {
  listByType(limit?: number, contentType?: ContentType): ClipboardItemDisplay[]
} {
  api.runMigration(
    `
    CREATE TABLE IF NOT EXISTS clipboard_items (
      id TEXT PRIMARY KEY,
      timestamp INTEGER NOT NULL,
      content_type TEXT NOT NULL,
      text_content TEXT,
      raw_data BLOB NOT NULL,
      source_app TEXT,
      hash TEXT NOT NULL UNIQUE,
      preview TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_clipboard_items_ts ON clipboard_items(timestamp DESC);
    `
  )

  const db = (): ReturnType<ProMainApi['getDB']> => api.getDB()

  return {
    insert(item: Omit<ClipboardItem, 'id'>): ClipboardItem | null {
      const conn = db()
      const existing = conn
        .prepare('SELECT id FROM clipboard_items WHERE hash = ?')
        .get(item.hash) as { id: string } | undefined

      if (existing) {
        conn
          .prepare('UPDATE clipboard_items SET timestamp = ? WHERE id = ?')
          .run(item.timestamp, existing.id)
        return null
      }

      const id = crypto.randomUUID()
      const preview = makePreview(item.contentType, item.textContent)
      conn
        .prepare(
          `INSERT INTO clipboard_items (id, timestamp, content_type, text_content, raw_data, source_app, hash, preview)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          id,
          item.timestamp,
          item.contentType,
          item.textContent,
          Buffer.from(item.rawData),
          item.sourceApp,
          item.hash,
          preview
        )

      // Prune beyond cap
      conn
        .prepare(
          `DELETE FROM clipboard_items WHERE id NOT IN (
            SELECT id FROM clipboard_items ORDER BY timestamp DESC LIMIT ?
          )`
        )
        .run(MAX_STORED_ITEMS)

      return { ...item, id }
    },

    list(limit = 100): ClipboardItemDisplay[] {
      return this.listByType(limit)
    },

    listByType(limit = 100, contentType?: ContentType): ClipboardItemDisplay[] {
      const conn = db()
      const safeLimit = Math.max(1, Math.min(500, Number(limit) || 100))
      const rows = (
        contentType
          ? conn
              .prepare(
                `SELECT id, timestamp, content_type, text_content, source_app, preview
                 FROM clipboard_items
                 WHERE content_type = ?
                 ORDER BY timestamp DESC
                 LIMIT ?`
              )
              .all(contentType, safeLimit)
          : conn
              .prepare(
                `SELECT id, timestamp, content_type, text_content, source_app, preview
                 FROM clipboard_items
                 ORDER BY timestamp DESC
                 LIMIT ?`
              )
              .all(safeLimit)
      ) as Array<{
        id: string
        timestamp: number
        content_type: ContentType
        text_content: string | null
        source_app: string | null
        preview: string
      }>

      return rows.map((row) => ({
        id: row.id,
        timestamp: row.timestamp,
        contentType: row.content_type,
        textContent: row.text_content,
        sourceApp: row.source_app,
        preview: row.preview || makePreview(row.content_type, row.text_content)
      }))
    },

    get(id: string): ClipboardItem | null {
      const row = db()
        .prepare(
          `SELECT id, timestamp, content_type, text_content, raw_data, source_app, hash
           FROM clipboard_items WHERE id = ?`
        )
        .get(id) as
        | {
            id: string
            timestamp: number
            content_type: ContentType
            text_content: string | null
            raw_data: Buffer
            source_app: string | null
            hash: string
          }
        | undefined
      if (!row) return null
      return {
        id: row.id,
        timestamp: row.timestamp,
        contentType: row.content_type,
        textContent: row.text_content,
        rawData: new Uint8Array(row.raw_data),
        sourceApp: row.source_app,
        hash: row.hash
      }
    },

    remove(id: string): void {
      db().prepare('DELETE FROM clipboard_items WHERE id = ?').run(id)
    },

    clear(): void {
      db().prepare('DELETE FROM clipboard_items').run()
    },

    count(): number {
      const row = db().prepare('SELECT COUNT(*) AS c FROM clipboard_items').get() as
        { c: number } | undefined
      return row?.c ?? 0
    }
  }
}

function broadcastClipboardChanged(): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) win.webContents.send(CLIPBOARD_CHANGED_CHANNEL)
  }
}

function synthesizePaste(): void {
  void pasteIntoWindow().catch((error) => console.error('[pro] paste failed', error))
}

let popupWindow: BrowserWindow | null = null

function openClipboardPopup(): void {
  if (popupWindow && !popupWindow.isDestroyed()) {
    popupWindow.show()
    popupWindow.focus()
    return
  }
  const cursor = screen.getCursorScreenPoint()
  const display = screen.getDisplayNearestPoint(cursor)
  const width = 440
  const height = 420
  const x = Math.round(display.workArea.x + (display.workArea.width - width) / 2)
  const y = Math.round(display.workArea.y + (display.workArea.height - height) / 3)

  popupWindow = new BrowserWindow({
    width,
    height,
    x,
    y,
    frame: false,
    resizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  popupWindow.on('blur', () => {
    if (popupWindow && !popupWindow.isDestroyed()) popupWindow.hide()
  })
  popupWindow.on('closed', () => {
    popupWindow = null
  })
  popupWindow.once('ready-to-show', () => {
    popupWindow?.show()
    popupWindow?.focus()
  })

  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (devUrl) {
    void popupWindow.loadURL(`${devUrl}#clip-popup`)
  } else {
    void popupWindow.loadFile(path.join(__dirname, '../renderer/index.html'), {
      hash: 'clip-popup'
    })
  }
}

export function registerClipboardService(api: ProMainApi): void {
  ensureProCrmSchema(api)
  let monitoringEnabled = getProKv<boolean>(api, CLIPBOARD_MONITORING_KEY, true)
  const store = createSqliteClipboardStore(api)
  const bridge = new ElectronClipboardBridge(clipboard, nativeImage)
  const engine = new ClipboardEngine({
    bridge,
    store,
    hash: (data) => crypto.createHash('sha256').update(data).digest('hex'),
    pollIntervalMs: 500
  })

  const offItem = engine.onItem(() => {
    broadcastClipboardChanged()
  })
  if (monitoringEnabled) engine.start()

  const broadcastMonitoringChanged = (): void => {
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) {
        win.webContents.send(CLIPBOARD_MONITORING_CHANGED_CHANNEL, { enabled: monitoringEnabled })
      }
    }
  }

  const shortcut = process.platform === 'linux' ? 'Control+Alt+V' : 'CommandOrControl+Shift+C'
  let shortcutRegistered = false
  try {
    shortcutRegistered = globalShortcut.register(shortcut, () => {
      if (popupWindow && !popupWindow.isDestroyed() && popupWindow.isVisible()) {
        popupWindow.hide()
      } else {
        openClipboardPopup()
      }
    })
  } catch {
    shortcutRegistered = false
  }

  api.registerIpcHandler('clipboard:list', (_event, limit?: unknown, contentType?: unknown) => {
    const validType =
      contentType === 'text' ||
      contentType === 'rtf' ||
      contentType === 'image' ||
      contentType === 'file'
        ? contentType
        : undefined
    return store.listByType(typeof limit === 'number' ? limit : 100, validType)
  })

  api.registerIpcHandler('clipboard:get', (_event, id: unknown) => {
    const item = store.get(String(id ?? ''))
    if (!item) return null
    return {
      id: item.id,
      timestamp: item.timestamp,
      contentType: item.contentType,
      textContent: item.textContent,
      sourceApp: item.sourceApp,
      preview: makePreview(item.contentType, item.textContent),
      imageDataUrl:
        item.contentType === 'image'
          ? `data:image/png;base64,${Buffer.from(item.rawData).toString('base64')}`
          : undefined
    }
  })

  api.registerIpcHandler('clipboard:restore', (_event, clipId: unknown) => {
    const item = store.get(String(clipId ?? ''))
    if (!item) return false
    bridge.write(item)
    return true
  })

  api.registerIpcHandler('clipboard:paste', (_event, clipId: unknown) => {
    const item = store.get(String(clipId ?? ''))
    if (!item) return false
    bridge.write(item)
    if (popupWindow && !popupWindow.isDestroyed()) popupWindow.hide()
    setTimeout(() => synthesizePaste(), 80)
    return true
  })

  api.registerIpcHandler('clipboard:delete', (_event, clipId: unknown) => {
    store.remove(String(clipId ?? ''))
    broadcastClipboardChanged()
    return true
  })

  api.registerIpcHandler('clipboard:clear', () => {
    store.clear()
    broadcastClipboardChanged()
    return true
  })

  api.registerIpcHandler('clipboard:popup:open', () => {
    openClipboardPopup()
    return true
  })

  api.registerIpcHandler('clipboard:popup:close', () => {
    if (popupWindow && !popupWindow.isDestroyed()) popupWindow.hide()
    return true
  })

  api.registerIpcHandler('clipboard:monitoring:get', () => ({ enabled: monitoringEnabled }))

  api.registerIpcHandler('clipboard:monitoring:set', (_event, enabled: unknown) => {
    const next = Boolean(enabled)
    setProKv(api, CLIPBOARD_MONITORING_KEY, next)
    monitoringEnabled = next
    if (monitoringEnabled) {
      engine.start()
    } else {
      engine.stop()
    }
    broadcastMonitoringChanged()
    return { enabled: monitoringEnabled }
  })

  api.registerIpcHandler(
    'clipboard:redact',
    async (
      _event,
      payload?: { id?: string; text?: string; writeToClipboard?: boolean }
    ) => {
      const item = payload?.id ? store.get(String(payload.id)) : null
      if (payload?.id && !item) {
        return { ok: false, error: 'Clipboard item not found', findings: [] }
      }
      if (item?.contentType === 'image') {
        try {
          const res = await redactImage(Buffer.from(item.rawData))
          const outBuf = Buffer.from(res.buffer)
          if (payload?.writeToClipboard && res.boxesRedacted > 0) {
            clipboard.writeImage(nativeImage.createFromBuffer(outBuf))
          }
          return {
            ok: true,
            contentType: 'image' as const,
            boxesRedacted: res.boxesRedacted,
            findings: res.findings,
            imageDataUrl: `data:image/png;base64,${outBuf.toString('base64')}`
          }
        } catch (err) {
          return {
            ok: false,
            error: err instanceof Error ? err.message : 'Image redaction failed.',
            findings: []
          }
        }
      }
      const source = payload?.text ?? item?.textContent ?? ''
      const res = redactText(source)
      if (payload?.writeToClipboard) {
        clipboard.writeText(res.redacted)
      }
      return {
        ok: true,
        contentType: 'text' as const,
        redacted: res.redacted,
        totalRedactions: res.totalRedactions,
        findings: res.findings
      }
    }
  )

  api.registerIpcHandler('clipboard:classify', (_event, text: unknown) => {
    const source = String(text ?? '')
    const kind = detectClipboardKind(source)
    return { kind, transforms: getSuggestedTransforms(kind) }
  })

  api.registerIpcHandler(
    'clipboard:transform',
    async (
      _event,
      payload?: {
        id?: string
        text?: string
        transformId?: ClipboardTransformId
        copyResult?: boolean
      }
    ) => {
      const item = payload?.id ? store.get(String(payload.id)) : null
      const sourceText = payload?.text ?? item?.textContent ?? ''
      if (!payload?.transformId) {
        return { ok: false, output: '', kind: 'prose' as const, error: 'Missing transformId' }
      }
      const res = await runClipboardTransform(api, sourceText, payload.transformId)
      if (res.ok && payload.copyResult) {
        clipboard.writeText(res.output)
      }
      return res
    }
  )

  api.registerIpcHandler('pro:clipboard:write-text', (_event, text: unknown) => {
    clipboard.writeText(String(text ?? ''))
    return true
  })

  api.registerShutdownOwner('clipboard', () => {
    offItem()
    engine.stop()
    if (shortcutRegistered) {
      try {
        globalShortcut.unregister(shortcut)
      } catch {
        // app may be quitting
      }
    }
    if (popupWindow && !popupWindow.isDestroyed()) {
      popupWindow.destroy()
      popupWindow = null
    }
  })
}
