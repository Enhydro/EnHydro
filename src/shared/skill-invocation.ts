/** Resolve a slash command or a direct request against the skills the caller allows. */
export function findSkillInvocation(
  prompt: string,
  installed: readonly { name: string }[]
): { name: string; prompt: string } | undefined {
  const findInstalled = (name: string): string | undefined =>
    installed.find((skill) => skill.name.toLowerCase() === name.toLowerCase())?.name

  for (const mention of prompt.matchAll(/(^|\s)\/([A-Za-z0-9_-]+)(?=\s|$)/g)) {
    const name = findInstalled(mention[2]!)
    if (!name) continue
    const start = mention.index + mention[1]!.length
    return {
      name,
      prompt:
        `${prompt.slice(0, start).trimEnd()} ${prompt.slice(mention.index + mention[0].length).trimStart()}`.trim()
    }
  }

  const request =
    /^(?:please\s+)?use\s+the\s+([A-Za-z0-9_-]+(?:[ \t]+[A-Za-z0-9_-]+)*)\s+skill\b/i.exec(
      prompt.trimStart()
    )
  if (!request) return undefined
  const requestedName = request[1]!
  const name = findInstalled(requestedName) ?? findInstalled(requestedName.replace(/\s+/g, '-'))
  return name ? { name, prompt } : undefined
}
