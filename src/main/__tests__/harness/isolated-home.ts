/**
 * Point the user's home at `directory`, so model discovery does not read the LM Studio or Ollama
 * folders of whoever runs the tests. Returns the restore step.
 */
export function useIsolatedHome(directory: string): () => void {
  const variables = ['HOME', 'USERPROFILE', 'OLLAMA_MODELS'] as const
  const previous = variables.map((name) => [name, process.env[name]] as const)
  process.env.HOME = directory
  process.env.USERPROFILE = directory
  delete process.env.OLLAMA_MODELS
  return () => {
    for (const [name, value] of previous) {
      if (value === undefined) delete process.env[name]
      else process.env[name] = value
    }
  }
}
