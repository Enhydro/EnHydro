const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const root = 'C:/Users/Makin/OneDrive/Desktop/OGAD/src'
const files = []
function walk(dir) { for (const ent of fs.readdirSync(dir,{withFileTypes:true})) { const f=path.join(dir,ent.name); if(ent.isDirectory()) walk(f); else if(/\.tsx?$/.test(f)) files.push(f) } }
walk(root)
const uses = new Map()
for (const file of files) {
 const text=fs.readFileSync(file,'utf8'), sf=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,file.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS)
 for (const n of sf.statements) if(ts.isImportDeclaration(n) && ts.isStringLiteral(n.moduleSpecifier) && n.moduleSpecifier.text.startsWith('@offgrid/operator-ui')) {
  const spec=n.moduleSpecifier.text, clause=n.importClause
  const row=uses.get(spec)||{files:new Set(),value:new Set(),type:new Set(),default:false,namespace:false}
  row.files.add(path.relative(root,file))
  if(clause){ if(clause.name) row[clause.isTypeOnly?'type':'value'].add('default')
   const b=clause.namedBindings
   if(b && ts.isNamespaceImport(b)) row.namespace=true
   if(b && ts.isNamedImports(b)) for(const el of b.elements) row[el.isTypeOnly||clause.isTypeOnly?'type':'value'].add(el.propertyName?.text||el.name.text)
  }
  uses.set(spec,row)
 }
}
const out=Object.fromEntries([...uses].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,{files:[...v.files].sort(),value:[...v.value].sort(),type:[...v.type].sort(),namespace:v.namespace}]))
fs.writeFileSync('actual-imports.json',JSON.stringify(out,null,2))
console.log(`${uses.size} imported subpaths; ${[...uses.values()].reduce((n,x)=>n+x.files.size,0)} importer-file links`)
for(const [k,v] of Object.entries(out)) console.log(`${k}: ${v.value.join(', ')}${v.type.length?`; type: ${v.type.join(', ')}`:''}`)
