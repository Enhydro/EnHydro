import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import istanbul from 'istanbul-lib-coverage'

const [scope, ...args] = process.argv.slice(2)
const reports = args.filter((arg) => !arg.startsWith('--coarse='))
const coarseReports = args
  .filter((arg) => arg.startsWith('--coarse='))
  .map((arg) => arg.slice('--coarse='.length))
if (!scope || reports.length === 0) {
  throw new Error(
    'Usage: node scripts/new-code-coverage.mjs <directory> <report>... [--coarse=<report>]'
  )
}

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trimEnd()
}

function repositoryPath(file) {
  return path.relative(process.cwd(), path.resolve(file)).split(path.sep).join('/')
}

function addedLineRanges(base, scope) {
  const diff = git(
    '-c',
    'core.quotePath=false',
    'diff',
    '--no-color',
    '--no-ext-diff',
    '--no-prefix',
    '--unified=0',
    base,
    '--',
    scope
  )
  const byFile = new Map()
  let file = ''
  for (const line of diff.split('\n')) {
    if (line.startsWith('diff --git ')) {
      file = ''
    } else if (!file && line.startsWith('+++ ')) {
      file = line.slice(4).replace(/\t$/, '')
    }
    const range = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(line)
    if (!range || !file || file === '/dev/null' || (scope === '.' && file.startsWith('pro/'))) {
      continue
    }
    const start = Number(range[1])
    const count = Number(range[2] ?? 1)
    if (count === 0) continue
    const ranges = byFile.get(file) ?? []
    ranges.push([start, start + count - 1])
    byFile.set(file, ranges)
  }
  return byFile
}

function readCoverage(file) {
  const report = JSON.parse(readFileSync(file, 'utf8'))
  return Object.entries(report).map(([name, entry]) => ({
    ...entry,
    path: repositoryPath(entry.path ?? name)
  }))
}

function metric() {
  return { covered: 0, total: 0 }
}

function record(metric, covered) {
  metric.total += 1
  if (covered) metric.covered += 1
}

const base = process.env.COVERAGE_BASE
const revision = base && !/^0+$/.test(base) ? base : 'HEAD^'
const changed = addedLineRanges(revision, scope)
const coverage = istanbul.createCoverageMap({})
for (const report of reports) {
  for (const entry of readCoverage(report)) {
    if (changed.has(entry.path)) coverage.addFileCoverage(entry)
  }
}

const coarseCovered = new Map()
for (const report of coarseReports) {
  for (const entry of readCoverage(report)) {
    if (!changed.has(entry.path)) continue
    const lines = coarseCovered.get(entry.path) ?? new Set()
    for (const [line, hits] of Object.entries(
      istanbul.createFileCoverage(entry).getLineCoverage()
    )) {
      if (hits > 0) lines.add(Number(line))
    }
    coarseCovered.set(entry.path, lines)
  }
}

const totals = { lines: metric(), statements: metric(), functions: metric(), branches: metric() }
for (const file of coverage.files()) {
  const ranges = changed.get(file)
  const includes = (line) => ranges.some(([start, end]) => start <= line && line <= end)
  const report = coverage.fileCoverageFor(file)
  const extraLines = coarseCovered.get(file)
  for (const [line, hits] of Object.entries(report.getLineCoverage())) {
    const number = Number(line)
    if (includes(number)) record(totals.lines, hits > 0 || extraLines?.has(number))
  }
  for (const [id, location] of Object.entries(report.statementMap)) {
    if (includes(location.start.line)) record(totals.statements, report.s[id] > 0)
  }
  for (const [id, definition] of Object.entries(report.fnMap)) {
    if (includes(definition.decl.start.line)) record(totals.functions, report.f[id] > 0)
  }
  for (const [id, branch] of Object.entries(report.branchMap)) {
    branch.locations.forEach((location, index) => {
      if (includes(location.start.line)) record(totals.branches, report.b[id][index] > 0)
    })
  }
}

console.log(`New-code coverage in ${scope} across ${coverage.files().length} instrumented files`)
for (const [name, { covered, total }] of Object.entries(totals)) {
  const percent = total === 0 ? 'n/a' : `${((covered / total) * 100).toFixed(1)}%`
  console.log(`  ${name.padEnd(10)} ${percent} (${covered}/${total})`)
}
