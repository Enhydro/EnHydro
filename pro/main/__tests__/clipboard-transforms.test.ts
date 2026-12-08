import { describe, expect, it } from 'vitest'
import {
  detectClipboardKind,
  getSuggestedTransforms,
  runDeterministicTransform
} from '../clipboard/clipboard-transforms'

describe('clipboard-transforms', () => {
  it('classifies JSON, CSV, stacktraces, SQL, code, and prose accurately', () => {
    expect(detectClipboardKind('{"name": "EnHydro", "ok": true}')).toBe('json')
    expect(detectClipboardKind('name,role,score\nAlice,Dev,99\nBob,QA,95')).toBe('csv')
    expect(
      detectClipboardKind('TypeError: Cannot read properties of undefined\n  at foo (app.ts:12:5)')
    ).toBe('stacktrace')
    expect(detectClipboardKind('select id, name from users where active = 1 order by id')).toBe(
      'sql'
    )
    expect(detectClipboardKind('export function greet(name: string) { return name }')).toBe('code')
    expect(detectClipboardKind('Remember to buy milk and send the weekly update.')).toBe('prose')
  })

  it('suggests relevant transforms for detected kind', () => {
    const jsonOpts = getSuggestedTransforms('json')
    expect(jsonOpts.map((o) => o.id)).toEqual(['fix-json', 'json-to-ts'])
  })

  it('repairs loose JSON and converts JSON to TypeScript types', () => {
    const fixed = runDeterministicTransform("{ name: 'EnHydro', count: 3, }", 'fix-json')
    expect(fixed?.ok).toBe(true)
    expect(JSON.parse(fixed?.output ?? '')).toEqual({ name: 'EnHydro', count: 3 })

    const ts = runDeterministicTransform('{"id": 1, "tags": ["ai"]}', 'json-to-ts')
    expect(ts?.ok).toBe(true)
    expect(ts?.output).toContain('type ClipboardPayload =')
    expect(ts?.output).toContain('id: number')
    expect(ts?.output).toContain('tags: string[]')
  })

  it('converts CSV to Markdown table and formats SQL', () => {
    const md = runDeterministicTransform('name,role\nAlice,Dev\nBob,QA', 'csv-to-markdown')
    expect(md?.ok).toBe(true)
    expect(md?.output).toContain('| name | role |')
    expect(md?.output).toContain('| --- | --- |')
    expect(md?.output).toContain('| Alice | Dev |')

    const sql = runDeterministicTransform('select id, name from users where active = 1', 'format-sql')
    expect(sql?.ok).toBe(true)
    expect(sql?.output).toContain('SELECT')
    expect(sql?.output).toContain('\nFROM')
    expect(sql?.output).toContain('\nWHERE')
  })
})
