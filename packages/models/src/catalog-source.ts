const HUGGING_FACE_BASE_URL = 'https://huggingface.co'

/** Off Grid AI's own conversions live under this Hugging Face profile. */
export const OFF_GRID_HF_ORG = 'off-grid-ai'
/**
 * The profile's earlier name. Hugging Face redirects it, and catalog ids keep it on purpose: an id is
 * how installed models and active selections are saved, so renaming one would orphan them.
 */
export const LEGACY_OFF_GRID_HF_ORG = 'offgrid-ai'

/** Whether a model id or repo is one of Off Grid AI's own conversions, under either profile name. */
export function isOffGridHfRepo(id: string): boolean {
  const org = id.toLowerCase().split('/')[0]
  return org === OFF_GRID_HF_ORG || org === LEGACY_OFF_GRID_HF_ORG
}

/** The Hugging Face repo for a model id: an id saved under the earlier profile name points at the current one. */
export function huggingFaceRepoFor(id: string): string {
  const [org, ...rest] = id.split('/')
  return org?.toLowerCase() === LEGACY_OFF_GRID_HF_ORG && rest.length > 0
    ? [OFF_GRID_HF_ORG, ...rest].join('/')
    : id
}

export function resolveModelFile(
  repo: string,
  file: string,
  revision = 'main'
): string {
  return `${HUGGING_FACE_BASE_URL}/${repo}/resolve/${revision}/${file}`
}
