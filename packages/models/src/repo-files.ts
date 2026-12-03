// Which files in a model repo are the model, which are its vision projector, and which are neither.
// One rule for every app (moved from mobile, where a mispaired projector broke vision on a device).

/** An MTP head published beside a model ("MTP/mtp-….gguf", "…-MTP-ONLY-….gguf"). It is not a size of
 *  the model: it downloads with MTP, never as a quantization choice. */
export function isMtpHeadFile(path: string): boolean {
  const name = path.split('/').pop() ?? path
  return /(^|\/)mtp\//i.test(path) || /^mtp[-_]/i.test(name) || /mtp[-_]only/i.test(name)
}

/** A draft model published beside the main one (DFlash, DSpark): it speeds the model up, it is not
 *  a size of it. */
export function isDraftModelFile(path: string): boolean {
  const name = path.split('/').pop() ?? path
  return /(?:^|[-_.])(?:dflash\d*|dspark)(?:[-_.]|$)/i.test(name)
}

/** An importance matrix ("…-imatrix.gguf", "imatrix.dat"): the calibration data a quantizer used,
 *  not a model. Downloaded on its own it loads as nothing. */
export function isImatrixFile(path: string): boolean {
  const name = path.split('/').pop() ?? path
  return /(?:^|[-_.])imatrix(?:[-_.]|$)/i.test(name)
}

const SPLIT_PART = /^(.*)-(\d{5})-of-(\d{5})(\.gguf)$/i

/** One part of a model Hugging Face split into several files ("…-00001-of-00003.gguf"). The model is
 *  all of its parts together; llama.cpp loads them from the first part's path. */
export function isSplitGgufPart(path: string): boolean {
  return SPLIT_PART.test(path.split('/').pop() ?? path)
}

/** A split model's name as a person reads it: without its part number ("…-Q8_0.gguf"); a whole
 *  file's name unchanged. */
export function splitGgufModelName(path: string): string {
  return path.replace(/-\d{5}-of-\d{5}(?=\.gguf$)/i, '')
}

/** Every part's path of the split model a file belongs to, in order; just the path for a whole file. */
export function splitGgufPartNames(path: string): string[] {
  const match = SPLIT_PART.exec(path)
  if (!match) return [path]
  const [, stem, , count, ext] = match
  return Array.from({ length: Number(count) }, (_, i) => `${stem}-${String(i + 1).padStart(5, '0')}-of-${count}${ext}`)
}

/**
 * A repo's files as the sizes a person picks from: a complete split model becomes one entry, its
 * first part sized as the whole, with every part listed in order; a set missing a part is dropped,
 * since it loads as nothing. Whole files pass through unchanged.
 */
export function collapseSplitGgufParts<T extends { name: string; size: number }>(files: readonly T[]): Array<T & { parts?: T[] }> {
  const byName = new Map(files.map((file) => [file.name, file]))
  const out: Array<T & { parts?: T[] }> = []
  for (const file of files) {
    if (!isSplitGgufPart(file.name)) {
      out.push(file)
      continue
    }
    const names = splitGgufPartNames(file.name)
    if (names[0] !== file.name) continue
    const parts = names.map((name) => byName.get(name))
    if (parts.some((part) => !part)) continue
    const complete = parts as T[]
    out.push({ ...file, size: complete.reduce((total, part) => total + part.size, 0), parts: complete })
  }
  return out
}

/** A file published beside a model that is not a size of it: an MTP head, a draft model or an
 *  importance matrix. The one rule every file list applies. */
export function isCompanionFile(path: string): boolean {
  return isMtpHeadFile(path) || isDraftModelFile(path) || isImatrixFile(path)
}

/**
 * The model-identity stem of a gguf or mmproj file name: lowercased, without the extension, the mmproj
 * marker and the quantization, so name and variant remain. gemma-4-E2B-it-Q4_K_M.gguf and
 * gemma-4-E2B-it-Q8_0-mmproj.gguf both reduce to `gemma4e2bit`; E4B stays distinct.
 */
export function modelIdentityStem(fileName: string): string {
  return (fileName.split('/').pop() ?? fileName)
    .toLowerCase()
    .replace(/\.gguf$/, '')
    .replace(/[-_.]?mmproj/g, '')
    // moondream names its weights `<name>-text-model-<prec>` beside `<name>-mmproj-<prec>`.
    .replace(/[-_.]text[-_]?model/g, '')
    // A build with its MTP head inside is the same model.
    .replace(/[-_.]mtp(?=[-_.]|$)/g, '')
    // unsloth's dynamic quants are `UD-<quant>`: packaging, not a variant.
    .replace(/[-_.]ud(?=[-_.](?:iq\d|q\d|f\d|fp16|bf16))/gi, '')
    // Quantization-aware training or distillation (`QAT-Q4_0`, LiquidAI's `QAD-Q4_0`): packaging too.
    .replace(/[-_.]qa[td](?=[-_.](?:iq\d|q\d|f\d|fp16|bf16))/gi, '')
    // Quantization and precision: Q4_K_M, IQ4_XS, Prism's PQ2_0 and PTQ1_0, F16, BF16, F32.
    .replace(/[-_.]?((?:p|pt|t)?i?q\d+[a-z0-9_]*|fp16|f16|f32|bf16)/gi, '')
    .replace(/[^a-z0-9]+/g, '')
}

/**
 * The projectors that may pair with a weights file: one named for this exact model and variant, else
 * the repo's generic ones (no model name, or the placeholder `model`). A projector named for a different
 * model is the wrong architecture and is never offered, even at the same quantization.
 */
export function projectorsFor<T extends { rfilename: string }>(weightName: string, projectors: T[]): T[] {
  const stem = modelIdentityStem(weightName)
  const exact = projectors.filter((file) => modelIdentityStem(file.rfilename) === stem)
  if (exact.length > 0) return exact
  return projectors.filter((file) => {
    const projectorStem = modelIdentityStem(file.rfilename)
    return projectorStem === '' || projectorStem === 'model'
  })
}
