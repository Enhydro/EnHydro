// Minimal local stand-in for the private @offgrid/executorch-speech package.
// The voice manifest is the one the installed app shipped (extracted from its bundle).
import { spawn } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, open, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'

export const speechCapabilities = {
  voices: [
    {
      id: 'af_heart',
      language: 'en-us',
      assets: {
        durationPredictor:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/duration_predictor_std.pte',
        synthesizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/synthesizer_std.pte',
        voice:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/voices/af_heart.bin',
        tagger:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-us/tags.json',
        lexicon:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-us/lexicon.json',
        neuralPhonemizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-us/phonemizer_en_us.pte'
      }
    },
    {
      id: 'af_river',
      language: 'en-us',
      assets: {
        durationPredictor:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/duration_predictor_std.pte',
        synthesizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/synthesizer_std.pte',
        voice:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/voices/af_river.bin',
        tagger:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-us/tags.json',
        lexicon:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-us/lexicon.json',
        neuralPhonemizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-us/phonemizer_en_us.pte'
      }
    },
    {
      id: 'af_sarah',
      language: 'en-us',
      assets: {
        durationPredictor:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/duration_predictor_std.pte',
        synthesizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/synthesizer_std.pte',
        voice:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/voices/af_sarah.bin',
        tagger:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-us/tags.json',
        lexicon:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-us/lexicon.json',
        neuralPhonemizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-us/phonemizer_en_us.pte'
      }
    },
    {
      id: 'am_adam',
      language: 'en-us',
      assets: {
        durationPredictor:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/duration_predictor_std.pte',
        synthesizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/synthesizer_std.pte',
        voice:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/voices/am_adam.bin',
        tagger:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-us/tags.json',
        lexicon:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-us/lexicon.json',
        neuralPhonemizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-us/phonemizer_en_us.pte'
      }
    },
    {
      id: 'am_michael',
      language: 'en-us',
      assets: {
        durationPredictor:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/duration_predictor_std.pte',
        synthesizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/synthesizer_std.pte',
        voice:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/voices/am_michael.bin',
        tagger:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-us/tags.json',
        lexicon:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-us/lexicon.json',
        neuralPhonemizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-us/phonemizer_en_us.pte'
      }
    },
    {
      id: 'am_santa',
      language: 'en-us',
      assets: {
        durationPredictor:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/duration_predictor_std.pte',
        synthesizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/synthesizer_std.pte',
        voice:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/voices/am_santa.bin',
        tagger:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-us/tags.json',
        lexicon:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-us/lexicon.json',
        neuralPhonemizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-us/phonemizer_en_us.pte'
      }
    },
    {
      id: 'bf_emma',
      language: 'en-gb',
      assets: {
        durationPredictor:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/duration_predictor_std.pte',
        synthesizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/synthesizer_std.pte',
        voice:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/voices/bf_emma.bin',
        tagger:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-gb/tags.json',
        lexicon:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-gb/lexicon.json',
        neuralPhonemizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-gb/phonemizer_en_gb.pte'
      }
    },
    {
      id: 'bm_daniel',
      language: 'en-gb',
      assets: {
        durationPredictor:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/duration_predictor_std.pte',
        synthesizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/synthesizer_std.pte',
        voice:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/voices/bm_daniel.bin',
        tagger:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-gb/tags.json',
        lexicon:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-gb/lexicon.json',
        neuralPhonemizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/en-gb/phonemizer_en_gb.pte'
      }
    },
    {
      id: 'df_anna',
      language: 'de',
      assets: {
        durationPredictor:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/german/duration_predictor_de.pte',
        synthesizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/german/synthesizer_de.pte',
        voice:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/voices/df_anna.bin',
        neuralPhonemizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/de/phonemizer_de.pte'
      }
    },
    {
      id: 'ef_dora',
      language: 'es',
      assets: {
        durationPredictor:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/duration_predictor_std.pte',
        synthesizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/synthesizer_std.pte',
        voice:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/voices/ef_dora.bin',
        neuralPhonemizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/es/phonemizer_es.pte'
      }
    },
    {
      id: 'em_alex',
      language: 'es',
      assets: {
        durationPredictor:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/duration_predictor_std.pte',
        synthesizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/synthesizer_std.pte',
        voice:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/voices/em_alex.bin',
        neuralPhonemizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/es/phonemizer_es.pte'
      }
    },
    {
      id: 'ff_siwis',
      language: 'fr',
      assets: {
        durationPredictor:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/duration_predictor_std.pte',
        synthesizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/synthesizer_std.pte',
        voice:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/voices/ff_siwis.bin',
        neuralPhonemizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/fr/phonemizer_fr.pte'
      }
    },
    {
      id: 'hf_alpha',
      language: 'hi',
      assets: {
        durationPredictor:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/duration_predictor_std.pte',
        synthesizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/synthesizer_std.pte',
        voice:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/voices/hf_alpha.bin',
        neuralPhonemizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/hi/phonemizer_hi.pte'
      }
    },
    {
      id: 'hm_omega',
      language: 'hi',
      assets: {
        durationPredictor:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/duration_predictor_std.pte',
        synthesizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/synthesizer_std.pte',
        voice:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/voices/hm_omega.bin',
        neuralPhonemizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/hi/phonemizer_hi.pte'
      }
    },
    {
      id: 'hm_psi',
      language: 'hi',
      assets: {
        durationPredictor:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/duration_predictor_std.pte',
        synthesizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/synthesizer_std.pte',
        voice:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/voices/hm_psi.bin',
        neuralPhonemizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/hi/phonemizer_hi.pte'
      }
    },
    {
      id: 'if_sara',
      language: 'it',
      assets: {
        durationPredictor:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/duration_predictor_std.pte',
        synthesizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/synthesizer_std.pte',
        voice:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/voices/if_sara.bin',
        neuralPhonemizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/it/phonemizer_it.pte'
      }
    },
    {
      id: 'im_nicola',
      language: 'it',
      assets: {
        durationPredictor:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/duration_predictor_std.pte',
        synthesizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/synthesizer_std.pte',
        voice:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/voices/im_nicola.bin',
        neuralPhonemizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/it/phonemizer_it.pte'
      }
    },
    {
      id: 'pf_dora',
      language: 'pt',
      assets: {
        durationPredictor:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/duration_predictor_std.pte',
        synthesizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/synthesizer_std.pte',
        voice:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/voices/pf_dora.bin',
        neuralPhonemizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/pt/phonemizer_pt.pte'
      }
    },
    {
      id: 'pm_mateusz',
      language: 'pl',
      assets: {
        durationPredictor:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/polish/duration_predictor_pl.pte',
        synthesizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/polish/synthesizer_pl.pte',
        voice:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/voices/pm_mateusz.bin',
        neuralPhonemizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/pl/phonemizer_pl.pte'
      }
    },
    {
      id: 'pm_santa',
      language: 'pt',
      assets: {
        durationPredictor:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/duration_predictor_std.pte',
        synthesizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/xnnpack/standard/synthesizer_std.pte',
        voice:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/voices/pm_santa.bin',
        neuralPhonemizer:
          'https://huggingface.co/software-mansion/react-native-executorch-kokoro/resolve/v0.9.0/phonemizer/pt/phonemizer_pt.pte'
      }
    }
  ]
}
export function findVoice(id) {
  const voice = speechCapabilities.voices.find((entry) => entry.id === id)
  if (!voice) throw new Error(`Unsupported voice: ${id}`)
  return voice
}

export async function prepareVoice(cacheDir, voiceId, onProgress, signal, bundledCacheDir) {
  await voiceAssets(cacheDir, voiceId, onProgress, signal, bundledCacheDir)
}

// The app locates complete caches by these names and this index (src/main/tts.ts).
function assetName(key, url) {
  const digest = createHash('sha256').update(url).digest('hex').slice(0, 12)
  return `${key}-${digest}-${basename(new URL(url).pathname)}`
}

async function readIndex(directory) {
  try {
    return JSON.parse(await readFile(join(directory, 'index.json'), 'utf8'))
  } catch {
    return {}
  }
}

async function cachedAsset(directory, name, url) {
  if (!directory) return null
  const record = (await readIndex(directory))[name]
  if (record?.url !== url || !(record.bytes > 0)) return null
  const file = join(directory, name)
  const size = await stat(file).then(
    (info) => info.size,
    () => -1
  )
  return size === record.bytes ? file : null
}

// Index updates are serialized so concurrent voices do not drop each other's records.
let indexWrites = Promise.resolve()
function recordAsset(directory, name, record) {
  const write = indexWrites.then(async () => {
    const index = await readIndex(directory)
    index[name] = record
    const temporary = join(directory, `index.json.${randomUUID()}.tmp`)
    await writeFile(temporary, JSON.stringify(index))
    await rename(temporary, join(directory, 'index.json'))
  })
  indexWrites = write.catch(() => {})
  return write
}

async function downloadAsset(directory, name, url, signal, onBytes) {
  await mkdir(directory, { recursive: true })
  const response = await fetch(url, { signal })
  if (!response.ok || !response.body) {
    throw new Error(`Voice download failed with HTTP ${response.status}.`)
  }
  const total = Number(response.headers.get('content-length')) || null
  const file = join(directory, name)
  const partial = `${file}.${randomUUID()}.partial`
  let bytes = 0
  try {
    const handle = await open(partial, 'w')
    try {
      for await (const chunk of response.body) {
        await handle.write(chunk)
        bytes += chunk.byteLength
        onBytes(bytes, total)
      }
    } finally {
      await handle.close()
    }
    if (bytes === 0 || (total && !response.headers.get('content-encoding') && bytes !== total)) {
      throw new Error('Voice download was incomplete.')
    }
    await rename(partial, file)
  } finally {
    await rm(partial, { force: true })
  }
  await recordAsset(directory, name, { url, bytes })
  return file
}

async function voiceAssets(cacheDir, voiceId, onProgress, signal, bundledCacheDir) {
  const entries = Object.entries(findVoice(voiceId).assets)
  const files = {}
  let downloadedBytes = 0
  for (const [position, [key, url]] of entries.entries()) {
    signal?.throwIfAborted()
    const name = assetName(key, url)
    const report = (fraction, bytes, totalBytes) =>
      onProgress?.({
        voiceId,
        percentage: Math.floor(((position + fraction) / entries.length) * 100),
        downloadedBytes: downloadedBytes + bytes,
        totalBytes,
        currentAsset: key
      })
    let file =
      (await cachedAsset(cacheDir, name, url)) ?? (await cachedAsset(bundledCacheDir, name, url))
    if (!file) {
      let received = 0
      file = await downloadAsset(cacheDir, name, url, signal, (bytes, total) => {
        received = bytes
        report(total ? Math.min(bytes / total, 1) : 0, bytes, null)
      })
      downloadedBytes += received
    }
    files[key] = file
    report(1, 0, null)
  }
  return files
}

const ASSET_FLAGS = {
  durationPredictor: '--duration-predictor',
  synthesizer: '--synthesizer',
  voice: '--voice',
  tagger: '--tagger',
  lexicon: '--lexicon',
  neuralPhonemizer: '--neural-phonemizer'
}

export class ExecutorchSpeechRuntime {
  constructor(cacheDir, executablePath, bundledCacheDir) {
    this.cacheDir = cacheDir
    this.executablePath = executablePath
    this.bundledCacheDir = bundledCacheDir
    this.children = new Set()
  }

  // One process per request: assets as flags, the text on stdin, a WAV written to --output.
  async synthesize(input) {
    const voice = findVoice(input.voiceId)
    const files = await voiceAssets(
      this.cacheDir,
      input.voiceId,
      input.onDownloadProgress,
      undefined,
      this.bundledCacheDir
    )
    const args = Object.entries(files).flatMap(([key, file]) => [ASSET_FLAGS[key], file])
    args.push('--language', voice.language, '--output', input.outputPath)
    if (input.speed) args.push('--speed', String(input.speed))
    await new Promise((resolve, reject) => {
      const child = spawn(this.executablePath, args, {
        stdio: ['pipe', 'ignore', 'pipe'],
        windowsHide: true
      })
      this.children.add(child)
      let stderr = ''
      child.stderr.setEncoding('utf8')
      child.stderr.on('data', (chunk) => {
        stderr = (stderr + chunk).slice(-4000)
      })
      // A runtime that exits early closes its input; the exit status reports why.
      child.stdin.on('error', () => {})
      child.on('error', (error) => {
        this.children.delete(child)
        reject(new Error(`The speech runtime could not start: ${error.message}`))
      })
      child.on('close', (code, signal) => {
        this.children.delete(child)
        if (code === 0) resolve()
        else {
          const status = code === null ? `signal ${signal}` : `code ${code}`
          reject(new Error(`The speech runtime exited with ${status}\n${stderr.trim()}`.trim()))
        }
      })
      child.stdin.end(input.text)
    })
    const size = await stat(input.outputPath).then(
      (info) => info.size,
      () => 0
    )
    if (size === 0) throw new Error('The speech runtime produced no audio.')
  }

  dispose() {
    for (const child of this.children) child.kill()
    this.children.clear()
  }
}
