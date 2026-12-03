// Writes dist/english-words.txt: the word list as a static file, for hosts that fetch it
// (a browser extension's content script, via setEnglishDictionarySource).
import { readdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const chunk = readdirSync(dist).find((f) => /^dictionary-data-.*\.js$/.test(f))
if (!chunk) throw new Error('dictionary-data chunk not found in dist; run tsup first')
const { WORDS } = await import(pathToFileURL(dist + chunk).href)
writeFileSync(dist + 'english-words.txt', WORDS)
console.log(`dist/english-words.txt: ${WORDS.split(' ').length} words`)
