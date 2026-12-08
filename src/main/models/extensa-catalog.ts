import type { ModelEntry } from '@offgrid/models'
import type { SafetensorsDirManifest, SafetensorsFileEntry } from './safetensors-dir'

const QWEN4_REV = 'b5e5f103d0413640b83981af5b9cb932fd0e6d53'
const QWEN4_BASE = `https://huggingface.co/RadixArk/Qwen4-35B-A3B-NVFP4/resolve/${QWEN4_REV}`

const DFLASH2_REV = '162f0a55c9d0649a91eaf7d4514df15f6c5c95c8'
const DFLASH2_BASE = `https://huggingface.co/RadixArk/Qwen4-35B-A3B-Dflash2/resolve/${DFLASH2_REV}`

function hfEntry(base: string, relativePath: string, bytes: number, sha256: string): SafetensorsFileEntry {
  return {
    relativePath,
    bytes,
    sha256,
    url: `${base}/${relativePath}`
  }
}

/**
 * Curated, pinned Hugging Face manifest for RadixArk/Qwen4-35B-A3B-NVFP4 (excludes unused Python scripts).
 */
export const QWEN4_35B_NVFP4_MANIFEST: SafetensorsDirManifest = {
  modelId: 'qwen4-35b-a3b-nvfp4',
  revision: QWEN4_REV,
  files: [
    hfEntry(QWEN4_BASE, 'config.json', 26083, 'a8ef46632c62dbc4a69372d806da844df0a7add1da899a8c9d4b973666f684e7'),
    hfEntry(QWEN4_BASE, 'configuration.json', 29, '8fa209ef18ac53dea0c47cf8d6f4e92c907565a4971bee413c1772e314a251fa'),
    hfEntry(QWEN4_BASE, 'generation_config.json', 201, 'fd7aeda4b1c5c23c80381ab32a06bde66a1da9a0266a3ae75eff7395c83a09fc'),
    hfEntry(QWEN4_BASE, 'hf_quant_config.json', 19278, 'dacf3dea8f63a9bc102a4b87368266b19af6a5d1a15284921ce8e1f2902fe228'),
    hfEntry(QWEN4_BASE, 'model.safetensors.index.json', 13708825, 'd9a3a102b669ec1be69fb9fd532e4f8dab63a6505240c677ae3a276ab215294c'),
    hfEntry(QWEN4_BASE, 'preprocessor_config.json', 476, '87f21cf5bc2c54d3932ae6f9c1a7a7bae4fa08f622a78b92242ff291f1aaad3b'),
    hfEntry(QWEN4_BASE, 'processor_config.json', 132, '7d9a7834fe6f1b1510142f99002d51cef1654761976925642f08997b4dc276af'),
    hfEntry(QWEN4_BASE, 'tiktoken.model', 4827458, '0962a705e31bbe4a227efd28017240ad97378a5aeb16ea0fa0b818048dda7315'),
    hfEntry(QWEN4_BASE, 'tokenizer_config.json', 7334, '905ca410d792e6ac350c8b3047f49ea51ab5e9a2e83f054226a68cf458112d15'),
    hfEntry(QWEN4_BASE, 'video_preprocessor_config.json', 471, 'c84e9c5e79d3d05b7cdd19362a03d9b41cc1cc1af4c41b7ddabe399c1628a85a'),
    hfEntry(QWEN4_BASE, 'tokenizer-compat/chat_template.jinja', 11897, '33d8fe1cbc49b3320af4afe54b00b9cb14dbf26745e2284fa601bbf46eb958e0'),
    hfEntry(QWEN4_BASE, 'tokenizer-compat/merges.txt', 3600846, 'c816d8f77053cf52c4e3f7eca130460b3f6cc72c1eac31bb0251db38a86a75dd'),
    hfEntry(QWEN4_BASE, 'tokenizer-compat/tokenizer.json', 13305274, 'acfb8b5f1aefe5b6705cb33f4bd82e0525efcd6c26658f26a15397696983262e'),
    hfEntry(QWEN4_BASE, 'tokenizer-compat/tokenizer_config.json', 8645, '316eca8075beddb07a7b31357de252d0a208b9e550d44ec723459e46c8dafda9'),
    hfEntry(QWEN4_BASE, 'tokenizer-compat/vocab.json', 6970804, 'af00aa80af1c7596b813f6f4123ffc70791aeafcf903f66dc5506cf8d93b7b42'),
    hfEntry(QWEN4_BASE, 'model-00001-of-00011.safetensors', 4320101152, '566336d97ebfd9aeb83093cf024d40a73240790201dc6c4010e3aa442f189f63'),
    hfEntry(QWEN4_BASE, 'model-00002-of-00011.safetensors', 4320101160, '8cb0444328c504137fca8ade50c3b4a9f6220cdd94c4a41e25a0bd77d30d5ab5'),
    hfEntry(QWEN4_BASE, 'model-00003-of-00011.safetensors', 4320101160, 'af172e98b6e71431dcaf0ce3c54c418af3b5771703d15d6bb11c19e52de9d35a'),
    hfEntry(QWEN4_BASE, 'model-00004-of-00011.safetensors', 4320101168, '082608a9178ef1ef898637e4efcdf538db94a22257f704cc9d359254e13950f3'),
    hfEntry(QWEN4_BASE, 'model-00005-of-00011.safetensors', 3200074952, '8fbb9547980711d6650a4711561d72df9495c657912726d5c567cf24070a970b'),
    hfEntry(QWEN4_BASE, 'model-00006-of-00011.safetensors', 5001858732, 'ffb28872f4e6b7ded5d607543b3efe7a2e4227997cd6688b8d3a22da18c4899f'),
    hfEntry(QWEN4_BASE, 'model-00007-of-00011.safetensors', 5003655704, 'a9c6ee89bdf9226257a667c6dde66d8a9ae981f1ae8282a8c8937439642b5bd3'),
    hfEntry(QWEN4_BASE, 'model-00008-of-00011.safetensors', 4985053736, '44312db528b88f06f84f33a2b18a5c8635ecbfa9d56fbfb10ab4474d2564239d'),
    hfEntry(QWEN4_BASE, 'model-00009-of-00011.safetensors', 5003360472, '268bd47f06b70c160ecd70a151e2ed5cc18c30af3c3b3f939b7841445fc8a307'),
    hfEntry(QWEN4_BASE, 'model-00010-of-00011.safetensors', 4783456968, '090252248c2837f16c172572f091256ec74f6af20f6911c111b66f9273f3168e'),
    hfEntry(QWEN4_BASE, 'model-00011-of-00011.safetensors', 1620050576, '367f88bb517355a26207ba4414cec3eca215340f5c0816bf7f2e21a9f29dade5')
  ]
}

export const QWEN4_35B_DFLASH2_MANIFEST: SafetensorsDirManifest = {
  modelId: 'qwen4-35b-a3b-dflash2',
  revision: DFLASH2_REV,
  files: [
    hfEntry(DFLASH2_BASE, 'config.json', 2072, '62812584d0cb5a1824a8141d7996cd546a97df952fe785a8e6e0c07e96a0801f'),
    hfEntry(DFLASH2_BASE, 'model.safetensors', 790326352, '50dd263ecee4e8e8ec26c1a7c3d3b9630450305483c35cad2f4b60cb7ad3dc9d')
  ]
}

export const EXTENSA_MODEL_MANIFESTS: Record<string, SafetensorsDirManifest> = {
  [QWEN4_35B_NVFP4_MANIFEST.modelId]: QWEN4_35B_NVFP4_MANIFEST,
  [QWEN4_35B_DFLASH2_MANIFEST.modelId]: QWEN4_35B_DFLASH2_MANIFEST
}

export function getExtensaModelManifest(modelId: string): SafetensorsDirManifest | undefined {
  return EXTENSA_MODEL_MANIFESTS[modelId]
}

export const QWEN4_35B_NVFP4_ID = QWEN4_35B_NVFP4_MANIFEST.modelId
export const QWEN4_35B_DFLASH2_ID = QWEN4_35B_DFLASH2_MANIFEST.modelId

/** Whether the id names an Extensa directory model (installed as <modelsDir>/<id>/). */
export function isExtensaModelId(modelId: string | null | undefined): boolean {
  return Boolean(modelId) && Object.hasOwn(EXTENSA_MODEL_MANIFESTS, modelId as string)
}

/** The drafter ships only to speed up the main model; it is never loaded as a chat model. */
export function isExtensaCompanionId(modelId: string | null | undefined): boolean {
  return modelId === QWEN4_35B_DFLASH2_ID
}

const EXTENSA_RUNTIME_NOTE =
  'Needs a Windows or Linux PC with an NVIDIA GPU and the Extensa CUDA runtime pack.'

/** Catalog files come straight from the pinned manifest, so size, checksum and URL cannot drift. */
function extensaFiles(manifest: SafetensorsDirManifest): ModelEntry['files'] {
  return manifest.files.map((file) => ({
    name: `${manifest.modelId}/${file.relativePath}`,
    url: file.url,
    sizeBytes: file.bytes,
    sha256: file.sha256,
    role: 'aux' as const
  }))
}

export const EXTENSA_CATALOG_ENTRIES: readonly ModelEntry[] = [
  {
    id: QWEN4_35B_NVFP4_ID,
    name: 'Qwen4 35B-A3B (NVFP4)',
    kind: 'text',
    org: 'RadixArk',
    description: `Mixture-of-experts model (35B total, 3B active per token) in NVFP4, served by the Extensa CUDA runtime. ${EXTENSA_RUNTIME_NOTE}`,
    params: 35,
    activeParams: 3,
    minRamGb: 32,
    quant: 'NVFP4',
    tags: ['Extensa', 'NVIDIA', 'MoE'],
    availabilityNote: EXTENSA_RUNTIME_NOTE,
    isNew: true,
    files: extensaFiles(QWEN4_35B_NVFP4_MANIFEST)
  },
  {
    id: QWEN4_35B_DFLASH2_ID,
    name: 'Qwen4 35B-A3B DFlash2 drafter',
    kind: 'text',
    org: 'RadixArk',
    description: `Speculative-decoding drafter for Qwen4 35B-A3B (NVFP4). A companion, not a chat model: it is attached automatically when installed beside the main model. ${EXTENSA_RUNTIME_NOTE}`,
    minRamGb: 32,
    tags: ['Extensa', 'NVIDIA', 'Drafter', 'Companion'],
    availabilityNote: EXTENSA_RUNTIME_NOTE,
    isNew: true,
    files: extensaFiles(QWEN4_35B_DFLASH2_MANIFEST)
  }
]
