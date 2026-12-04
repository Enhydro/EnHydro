// A real Electron main process with the real Pro activation, SQLite chats, vault file and
// encrypted bridge. OFFGRID_PRO selects the access level. The seeded pairing represents a
// browser paired before this app start.
import { app, BrowserWindow } from 'electron'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import http from 'node:http'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import {
  generateKeyPair,
  exportPublicKey,
  importPublicKey,
  deriveSessionKey,
  seal,
  open,
  requestAad,
  responseAad
} from '../../../src/main/extension-bridge/bridge-protocol'

const pro = process.env.OFFGRID_PRO === '1'
const timer = setTimeout(() => app.exit(1), 45_000)
const device = 'native-browser-001'
const origin = 'chrome-extension://abcdefghijklmnopabcdefghijklmnop'

type Reply = { result?: unknown; error?: string }

async function pairedBridge(): Promise<{
  call: (method: string, params?: Record<string, unknown>) => Promise<Reply & { wire: string }>
  close: () => Promise<void>
}> {
  const desktop = await generateKeyPair(true)
  const browser = await generateKeyPair(true)
  const profile = app.getPath('userData')
  await fs.mkdir(profile, { recursive: true })
  await fs.writeFile(
    path.join(profile, 'extension-bridge.json'),
    JSON.stringify({
      version: 1,
      key: {
        enc: 'none',
        data: JSON.stringify(await crypto.subtle.exportKey('jwk', desktop.privateKey))
      },
      browsers: [
        {
          id: device,
          name: 'Synthetic browser',
          publicKey: await exportPublicKey(browser.publicKey),
          pairedAt: Date.now()
        }
      ]
    })
  )
  const { handleExtensionBridge } = await import('../../../src/main/extension-bridge/bridge-http')
  const server = http.createServer((req, res) => {
    void handleExtensionBridge(
      req,
      res,
      new URL(req.url!, 'http://localhost').pathname,
      req.method!
    )
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`
  const info = (await (
    await fetch(base + '/v1/extension/info', { headers: { origin } })
  ).json()) as { publicKey: string }
  const key = await deriveSessionKey(
    browser.privateKey,
    (await importPublicKey(info.publicKey))!,
    device
  )
  return {
    async call(method, params = {}) {
      const id = randomUUID()
      const sealed = await seal(key, requestAad(device), { id, ts: Date.now(), method, params })
      const response = await fetch(base + '/v1/extension/rpc', {
        method: 'POST',
        headers: { origin, 'content-type': 'application/json' },
        body: JSON.stringify({ v: 1, d: device, ...sealed })
      })
      const wire = await response.text()
      assert.equal(response.status, 200, `${method}: ${wire}`)
      const reply = (await open(key, responseAad(device, id), JSON.parse(wire))) as Reply
      return { ...reply, wire }
    },
    close: () => new Promise<void>((resolve) => server.close(() => resolve()))
  }
}

app.on('window-all-closed', () => {})
app
  .whenReady()
  .then(async () => {
    const { loadProFeaturesMain, proMainActivationFailed } =
      await import('../../../src/main/bootstrap/loadProFeaturesMain')
    await loadProFeaturesMain()
    assert.equal(proMainActivationFailed(), false)
    // The desktop's own window: Vault handlers are reached over real IPC, as its screen does.
    const desktopWindow = new BrowserWindow({
      show: false,
      webPreferences: { nodeIntegration: true, contextIsolation: false, sandbox: false }
    })
    await desktopWindow.loadURL('data:text/html,<title>desktop</title>')
    const ipc = (channel: string, ...args: unknown[]): Promise<Record<string, unknown>> =>
      desktopWindow.webContents.executeJavaScript(
        `require('electron').ipcRenderer.invoke(...${JSON.stringify([channel, ...args])})`
      )
    const bridge = await pairedBridge()
    const { call } = bridge

    const state = (await call('state')).result as { features: Record<string, unknown> }
    assert.equal(state.features.pro, pro)
    assert.equal(state.features.vault, pro)
    // No Desktop-owned browser chat runs are registered, so none may be advertised.
    assert.equal(state.features.browserChat, 0)

    const vaultFile = path.join(app.getPath('userData'), 'vault.kdbx')
    const match = { type: 'match', origin: 'https://login.example.com' }
    const start = {
      runId: 'run-12345678',
      conversationId: 'native-chat-001',
      prompt: 'Hello',
      mode: 'chat'
    }
    if (!pro) {
      // Without Pro only access status and cleanup answer.
      for (const [method, params] of [
        ['conversations.list', {}],
        ['conversations.put', { conversation: {} }],
        ['chat.start', start],
        ['vault', { request: match }]
      ] as const) {
        assert.equal((await call(method, params)).error, 'pro_required', method)
      }
      await assert.rejects(ipc('vault:init', 'synthetic master password'), /No handler|failed/)
      await assert.rejects(fs.access(vaultFile))
    } else {
      // Chats are stored in the desktop's own database.
      const conversation = {
        id: 'native-chat-001',
        title: 'Synthetic chat',
        turns: [{ role: 'user', content: 'Where is the blue folder?' }]
      }
      assert.ok(!(await call('conversations.put', { conversation })).error)
      const listed = await call('conversations.list')
      assert.ok(Array.isArray(listed.result), JSON.stringify(listed.result))
      assert.ok(JSON.stringify(listed.result).includes('blue folder'))
      assert.ok(!listed.wire.includes('blue folder'), 'the reply must be encrypted')
      const found = await call('conversations.search', { query: 'blue folder' })
      assert.ok(JSON.stringify(found.result).includes(conversation.id), JSON.stringify(found))
      const { getRagMessages } = await import('../../../src/main/database')
      assert.equal(getRagMessages(conversation.id)[0]?.content, 'Where is the blue folder?')
      assert.equal((await call('chat.start', start)).error, 'chat_unavailable')
      assert.ok(!(await call('conversations.delete', { id: conversation.id })).error)
      assert.equal(getRagMessages(conversation.id).length, 0)

      const locked = (await call('vault', { request: match })).result
      assert.deepEqual(locked, { type: 'denied', reason: 'locked' })
      assert.equal((await ipc('vault:init', 'synthetic master password')).ok, true)
      const secret = 'synthetic-site-password-91'
      const added = await ipc('vault:entries:add', {
        kind: 'login',
        title: 'Example',
        username: 'person@example.com',
        password: secret,
        url: 'https://example.com'
      })
      assert.equal(added.ok, true)
      assert.ok(!(await fs.readFile(vaultFile)).includes(secret), 'the vault must be encrypted')
      const matches = (await call('vault', { request: match })).result as {
        entries: Array<{ uuid: string; username: string }>
      }
      assert.equal(matches.entries[0]?.uuid, added.uuid)
      assert.ok(!JSON.stringify(matches).includes(secret))
      const reveal = { type: 'reveal', uuid: added.uuid, origin: 'https://login.example.com' }
      const revealed = await call('vault', { request: reveal })
      assert.deepEqual(revealed.result, {
        type: 'credential',
        username: 'person@example.com',
        password: secret
      })
      assert.ok(!revealed.wire.includes(secret), 'the reply must be encrypted')
      const elsewhere = { ...reveal, origin: 'https://example.net' }
      assert.deepEqual((await call('vault', { request: elsewhere })).result, {
        type: 'denied',
        reason: 'origin_mismatch'
      })
      await ipc('vault:lock')
      assert.deepEqual((await call('vault', { request: reveal })).result, {
        type: 'denied',
        reason: 'locked'
      })
    }
    assert.ok(!(await call('unpair')).error)
    await bridge.close()
    console.log(`EXTENSION_CHAT_NATIVE_${pro ? 'PRO' : 'FREE'}_PASSED`)
    clearTimeout(timer)
    app.exit(0)
  })
  .catch((error) => {
    console.error(error)
    clearTimeout(timer)
    app.exit(1)
  })
