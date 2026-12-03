// Where text is shown as Markdown and where as plain text. Formatted dictation and the Structure
// rewrite use it to pick their output. Editable: a host merges the user's own entries over these.

export type FormatTarget = 'markdown' | 'plain'

/**
 * Known surfaces (a host name, an app bundle id, or an in-app surface) and how they render text.
 * Matched as a suffix of a host name or a case-insensitive bundle id / name.
 */
export const DEFAULT_FORMAT_TARGETS: Readonly<Record<string, FormatTarget>> = {
  notes: 'markdown',
  'app.slack.com': 'markdown',
  'com.tinyspeck.slackmacgap': 'markdown',
  'github.com': 'markdown',
  'gitlab.com': 'markdown',
  'notion.so': 'markdown',
  'www.notion.so': 'markdown',
  'notion.id': 'markdown',
  'linear.app': 'markdown',
  'discord.com': 'markdown',
  'com.hnc.discord': 'markdown',
  'md.obsidian': 'markdown',
  'mail.google.com': 'plain',
  'outlook.office.com': 'plain',
  'outlook.live.com': 'plain',
  'com.apple.mail': 'plain',
  'com.microsoft.outlook': 'plain',
  'com.apple.mobilesms': 'plain',
  'web.whatsapp.com': 'plain',
  'linkedin.com': 'plain',
  'x.com': 'plain',
  'twitter.com': 'plain'
}

/** The format for a surface; plain when unknown (plain text never shows stray symbols). */
export function formatTargetFor(
  surface: string | undefined,
  overrides: Readonly<Record<string, FormatTarget>> = {}
): FormatTarget {
  if (!surface) return 'plain'
  const s = surface.toLowerCase()
  const table = { ...DEFAULT_FORMAT_TARGETS, ...overrides }
  if (table[s]) return table[s] as FormatTarget
  for (const [key, target] of Object.entries(table)) {
    if (s.endsWith(`.${key}`) || s === key) return target
  }
  return 'plain'
}
