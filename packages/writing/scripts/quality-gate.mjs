// The writing quality gate. Scores the built checker on BEA-2019 dev and CoNLL-2014 (M2 files)
// and counts false flags on clean text, then fails when a number is worse than the baseline.
// The corpora are not in the repo (their licences differ); CI fetches them and passes the paths.
//
//   BEA2019_DEV_M2=… CONLL2014_M2=… CLEAN_TEXT_DIR=… node scripts/quality-gate.mjs [--update-baseline]
//
// Baseline (quality-baseline.json): falseFlagsPer1k was measured in live mode on desktop/docs/*.md
// (55 files, 136k words of our own writing). The F0.5 baselines are added on the first run with the
// corpora.
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  createChecker,
  parseM2,
  scoreM2,
  scoreFalseFlags,
  compareToBaseline
} from '../dist/index.js'

const baselinePath = fileURLToPath(new URL('../quality-baseline.json', import.meta.url))
const baseline = existsSync(baselinePath) ? JSON.parse(readFileSync(baselinePath, 'utf8')) : {}

const checker = createChecker({ mode: 'live' })
await checker.ready()
const check = (text) => checker.check(text)

const now = {}
const { BEA2019_DEV_M2, CONLL2014_M2, CLEAN_TEXT_DIR } = process.env
if (BEA2019_DEV_M2) {
  const s = await scoreM2(parseM2(readFileSync(BEA2019_DEV_M2, 'utf8')), check)
  now.bea2019DevF05 = s.f05
  console.log('BEA-2019 dev', s)
}
if (CONLL2014_M2) {
  const s = await scoreM2(parseM2(readFileSync(CONLL2014_M2, 'utf8')), check)
  now.conll2014F05 = s.f05
  console.log('CoNLL-2014', s)
}
if (CLEAN_TEXT_DIR) {
  const docs = readdirSync(CLEAN_TEXT_DIR)
    .filter((f) => /\.(md|txt)$/.test(f))
    .map((f) => readFileSync(join(CLEAN_TEXT_DIR, f), 'utf8'))
  const s = await scoreFalseFlags(docs, check)
  now.falseFlagsPer1k = s.per1k
  console.log('False flags', { words: s.words, flags: s.flags, per1k: s.per1k })
  for (const x of s.samples.slice(0, 20)) console.log(`  ${JSON.stringify(x.text)}: ${x.message}`)
}

if (process.argv.includes('--update-baseline')) {
  writeFileSync(baselinePath, JSON.stringify({ ...baseline, ...now }, null, 2) + '\n')
  console.log('Baseline updated.')
} else {
  const r = compareToBaseline(now, baseline)
  if (!r.pass) {
    console.error('Quality gate failed:\n  ' + r.failures.join('\n  '))
    process.exit(1)
  }
  console.log('Quality gate passed.')
}
