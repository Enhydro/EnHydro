#!/usr/bin/env node
// offgrid-i18n: the collect pass and the ratchet, run from an app's folder.
//
//   offgrid-i18n collect --app mobile --src src --src pro         writes catalogs/en/mobile.json
//   ... --keys @offgrid/features                                    also lists a package's I18N_KEYS: text
//                                                                   the app shows from data, not from JSX
//   offgrid-i18n collect --app mobile --src src --src pro --check  fails when that file is out of date
//   offgrid-i18n check                                              fails on stale, mismatched or new untranslated keys
//
// The app's own `typescript` parses its source, so the parser matches the app's syntax.
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync, mkdirSync } from 'node:fs'
import { join, relative, dirname } from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { collectStrings } from '../dist/collect.js'
import { checkCatalogs, keyOf, LOCALES, SOURCE_LOCALE } from '../dist/index.js'

const catalogs = join(dirname(fileURLToPath(import.meta.url)), '..', 'catalogs')
const SKIP = /^(node_modules|__tests__|__mocks__|coverage|dist|out|build|e2e|test-results|\..*)$/
const SOURCE = /\.(tsx?|jsx?)$/
const NOT_SOURCE = /\.(test|spec|d|stories)\.[jt]sx?$/

function walk(dir, out) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) { if (!SKIP.test(e.name)) walk(p, out) }
    else if (SOURCE.test(e.name) && !NOT_SOURCE.test(e.name)) out.push(p)
  }
  return out
}

const readJson = (p, fallback) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : fallback)
const asCatalog = (keys) => JSON.stringify(Object.fromEntries(keys.map((k) => [k, k])), null, 2) + '\n'

function args(argv) {
  const out = { src: [], keys: [] }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--src') out.src.push(argv[++i])
    else if (a === '--app') out.app = argv[++i]
    else if (a === '--keys') out.keys.push(argv[++i])
    else if (a === '--check') out.check = true
  }
  return out
}

function collect(opts) {
  if (!opts.app || opts.src.length === 0) throw new Error('collect needs --app <name> and at least one --src <dir>')
  const ts = createRequire(join(process.cwd(), 'package.json'))('typescript')
  const files = opts.src.filter((d) => existsSync(d) && statSync(d).isDirectory())
    .flatMap((d) => walk(d, []))
    .map((p) => ({ path: relative(process.cwd(), p), text: readFileSync(p, 'utf8') }))
  const collected = collectStrings(ts, files)
  const { problems } = collected
  // Text a package shows from data (onboarding's picks, for one): the package lists it as I18N_KEYS.
  const req = createRequire(join(process.cwd(), 'package.json'))
  const fromData = opts.keys.flatMap((name) => {
    const list = req(name).I18N_KEYS
    if (!Array.isArray(list)) throw new Error(`${name} has no I18N_KEYS list`)
    return list.map((text) => keyOf(text).key)
  })
  const keys = [...new Set([...collected.keys, ...fromData])].sort()
  for (const p of problems) console.error(p)
  const target = join(catalogs, SOURCE_LOCALE.code, `${opts.app}.json`)
  const next = asCatalog(keys)
  if (opts.check) {
    const current = existsSync(target) ? readFileSync(target, 'utf8') : ''
    if (current !== next) {
      console.error(`catalogs/en/${opts.app}.json is out of date. Run: offgrid-i18n collect --app ${opts.app} ${[...opts.src.map((s) => `--src ${s}`), ...opts.keys.map((k) => `--keys ${k}`)].join(' ')}`)
      return 1
    }
  } else {
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, next)
    console.log(`${opts.app}: ${keys.length} strings from ${files.length} files → catalogs/en/${opts.app}.json`)
  }
  return problems.length ? 1 : 0
}

function check() {
  const enDir = join(catalogs, SOURCE_LOCALE.code)
  const fileNames = existsSync(enDir) ? readdirSync(enDir).filter((f) => f.endsWith('.json')) : []
  const english = Object.fromEntries(fileNames.map((f) => [f.slice(0, -5), Object.keys(readJson(join(enDir, f), {}))]))
  const locales = {}
  for (const l of LOCALES) {
    if (l.code === SOURCE_LOCALE.code) continue
    locales[l.code] = Object.fromEntries(fileNames.map((f) => [f.slice(0, -5), readJson(join(catalogs, l.code, f), {})]))
  }
  const untranslated = readJson(join(catalogs, 'untranslated.json'), [])
  const { errors } = checkCatalogs({ english, locales, untranslated })
  for (const e of errors) console.error(e)
  if (!errors.length) console.log(`Translations OK: ${Object.values(english).flat().length} English strings, ${untranslated.length} still untranslated somewhere.`)
  return errors.length ? 1 : 0
}

const [cmd, ...rest] = process.argv.slice(2)
const code = cmd === 'collect' ? collect(args(rest)) : cmd === 'check' ? check() : (console.error('usage: offgrid-i18n collect|check'), 2)
process.exit(code)
