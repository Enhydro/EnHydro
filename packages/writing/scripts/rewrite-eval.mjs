// Run the rewrite-quality eval on a real local model: the llama-server the desktop app starts for its
// chat model (Gemma 4 E4B by default), called the way the desktop's Scribe calls it (one user turn,
// temperature 0.4, thinking off). Every case goes through WritingService.rewrite, so the shape
// checks, retries and the layout pass all run. Needs a built dist and a running server.
//
//   SCRIBE_LLAMA_URL=http://127.0.0.1:8439 npm run eval:model [-- --only what-we-do]
import { writeFileSync } from 'node:fs'
import { WritingService, runRewriteEval, REWRITE_EVAL_CASES } from '../dist/index.js'

const base = (process.env.SCRIBE_LLAMA_URL ?? 'http://127.0.0.1:8439').replace(/\/$/, '')
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : ''
const out = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : ''

async function chat(prompt, onToken, maxTokens) {
  const res = await fetch(`${base}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.4,
      max_tokens: maxTokens ?? 1024,
      stream: true,
      chat_template_kwargs: { enable_thinking: false }
    })
  })
  if (!res.ok || !res.body) throw new Error(`model server ${res.status}`)
  let text = ''
  let buf = ''
  const decoder = new TextDecoder()
  for await (const chunk of res.body) {
    buf += decoder.decode(chunk, { stream: true })
    const lines = buf.split('\n')
    buf = lines.pop() ?? ''
    for (const line of lines) {
      if (!line.startsWith('data:')) continue
      const data = line.slice(5).trim()
      if (data === '[DONE]') continue
      const t = JSON.parse(data).choices?.[0]?.delta?.content
      if (t) {
        text += t
        onToken(t)
      }
    }
  }
  return text
}

const client = {
  stream: (prompt, onToken, opts) => chat(prompt, onToken, opts?.maxTokens),
  json: async () => {
    throw new Error('not used by the rewrite eval')
  }
}

const service = new WritingService({ completion: client })
const cases = REWRITE_EVAL_CASES.filter((c) => !only || c.id.includes(only))
const model = await fetch(`${base}/v1/models`).then((r) => r.json()).then((j) => j.data?.[0]?.id ?? 'unknown', () => 'unreachable')
console.log(`model: ${model.split('/').pop()}  cases: ${cases.length}`)
const resets = new Map()
const started = Date.now()
const report = await runRewriteEval(async (req) => {
  const c = cases.find((x) => x.text === req.text && x.action === req.action && x.layout === req.layout)
  const why = []
  const text = await service.rewrite(req, () => {}, (d) => why.push(d))
  resets.set(c.id, why)
  return text
}, cases)
for (const r of report.results) {
  console.log(`\n${r.pass ? 'PASS' : 'FAIL'} ${r.id} (${r.action}, length ${Math.round(r.lengthRatio * 100)}%)`)
  if ((resets.get(r.id) ?? []).length) console.log(`  redone: ${resets.get(r.id).map((d) => d.join('; ')).join(' | ')}`)
  for (const f of r.failures) console.log(`  - ${f}`)
  console.log(r.output.replace(/^/gm, '    '))
}
console.log(`\n${report.passed}/${report.total} passed in ${Math.round((Date.now() - started) / 1000)}s on ${model.split('/').pop()}`)
if (out) writeFileSync(out, JSON.stringify({ model, ...report, resets: Object.fromEntries(resets) }, null, 2))
process.exitCode = report.passed === report.total ? 0 : 1
