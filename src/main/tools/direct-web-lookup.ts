/** Read-only lookups whose complete arguments are already in the user's message. */
export function directWebLookup(
  query: string
): { name: 'read_url' | 'web_search'; arguments: string } | undefined {
  const text = query.trim()
  const urlRequest =
    /^(?:(?:please\s+)?(?:summari[sz]e|read)\s+(https?:\/\/[^\s<>]+)|what\s+does\s+(https?:\/\/[^\s<>]+)\s+say\??)$/i.exec(
      text
    )
  const url = urlRequest?.[1] ?? urlRequest?.[2]
  if (url) return { name: 'read_url', arguments: JSON.stringify({ url }) }

  if (
    /^(?:what(?:'s| is) the )?(?:current )?weather (?:in|for) [\p{L}\p{N}\p{M} ,.‘’'-]+ (?:right now|today)\??$/iu.test(
      text
    ) &&
    !/\b(?:without|never|do not|don’t|don't)\b/i.test(text)
  ) {
    return { name: 'web_search', arguments: JSON.stringify({ query: text }) }
  }
  return undefined
}
