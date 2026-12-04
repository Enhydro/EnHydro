// Lists what the app imports from this package and fails on anything it does not export.
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..', '..')
const manifest = JSON.parse(readFileSync(join(here, 'package.json'), 'utf8'))
const NAME = manifest.name

function sources(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (['node_modules', 'dist', 'out', 'ui-library'].includes(entry.name)) return []
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return sources(path)
    return /\.tsx?$/.test(entry.name) ? [path] : []
  })
}

const uses = new Map()
for (const file of ['src', 'pro', 'packages'].flatMap((name) => sources(join(root, name)))) {
  const tree = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true)
  for (const node of tree.statements) {
    if (!ts.isImportDeclaration(node) && !ts.isExportDeclaration(node)) continue
    const from = node.moduleSpecifier?.text
    if (!from?.startsWith(`${NAME}/`)) continue
    const row = uses.get(from) ?? { files: new Set(), names: new Set() }
    uses.set(from, row)
    row.files.add(relative(root, file))
    const clause = node.importClause
    if (clause?.name) row.names.add('default')
    const bindings = clause?.namedBindings ?? node.exportClause
    for (const element of bindings?.elements ?? []) {
      row.names.add((element.propertyName ?? element.name).text)
    }
  }
}

const missing = []
const program = ts.createProgram(
  Object.values(manifest.exports).flatMap((target) =>
    target.types ? [join(here, target.types)] : []
  ),
  { moduleResolution: ts.ModuleResolutionKind.Bundler, module: ts.ModuleKind.ESNext, noEmit: true }
)
const checker = program.getTypeChecker()
for (const [specifier, row] of [...uses].sort(([a], [b]) => a.localeCompare(b))) {
  const target = manifest.exports[`.${specifier.slice(NAME.length).replace(/\?.*$/, '')}`]
  if (!target) {
    missing.push(specifier)
    continue
  }
  console.log(`${specifier}: ${[...row.names].sort().join(', ')}`)
  if (!target.types) continue
  const source = program.getSourceFile(join(here, target.types))
  const symbol = source && checker.getSymbolAtLocation(source)
  const exported = new Set(symbol ? checker.getExportsOfModule(symbol).map((s) => s.name) : [])
  for (const name of row.names) if (!exported.has(name)) missing.push(`${specifier} ${name}`)
}
console.log(`${uses.size} imported subpaths`)
if (missing.length) {
  console.error(`Missing:\n${missing.join('\n')}`)
  process.exitCode = 1
}
