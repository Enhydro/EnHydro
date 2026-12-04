import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { changePlan } from '../../../pro/main/power/coding-service'

const roots: string[] = []
afterEach(() => {
  vi.restoreAllMocks()
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true })
})
function fixture(): Parameters<typeof changePlan>[0] {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'coding-plan-'))
  roots.push(workspace)
  fs.writeFileSync(path.join(workspace, 'a.txt'), 'old')
  return {
    id: 'test',
    workspace,
    applied: false,
    createdAt: 0,
    operations: [
      { relPath: 'a.txt', original: 'old', existed: true, proposed: 'new', diff: '' },
      { relPath: 'b.txt', original: '', existed: false, proposed: 'created', diff: '' }
    ]
  }
}
it('rejects stale files and reverts newly created files', () => {
  const plan = fixture()
  fs.writeFileSync(path.join(plan.workspace, 'a.txt'), 'changed')
  expect(changePlan(plan, true).ok).toBe(false)
  expect(fs.existsSync(path.join(plan.workspace, 'b.txt'))).toBe(false)
  fs.writeFileSync(path.join(plan.workspace, 'a.txt'), 'old')
  expect(changePlan(plan, true).ok).toBe(true)
  expect(changePlan(plan, false).ok).toBe(true)
  expect(fs.readFileSync(path.join(plan.workspace, 'a.txt'), 'utf8')).toBe('old')
  expect(fs.existsSync(path.join(plan.workspace, 'b.txt'))).toBe(false)
})
it('restores earlier files when a later write fails', () => {
  const plan = fixture()
  const write = fs.writeFileSync.bind(fs)
  vi.spyOn(fs, 'writeFileSync').mockImplementation((file, ...args) => {
    if (String(file).endsWith('b.txt')) throw new Error('synthetic write failure')
    return Reflect.apply(write, fs, [file, ...args])
  })
  expect(changePlan(plan, true).ok).toBe(false)
  expect(fs.readFileSync(path.join(plan.workspace, 'a.txt'), 'utf8')).toBe('old')
})
