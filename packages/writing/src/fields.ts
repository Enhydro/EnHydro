// Where Scribe may help: one rule for every surface (the app's own boxes, the browser extension,
// the system-wide overlays on macOS, Windows and Linux, the phone). Pure: each surface reads its
// field into a FieldFacts and asks isProseField. Scribe helps where a person writes sentences, and
// stays out of everything else: secrets, form data (names, addresses, phone numbers), search and
// filter boxes, file and folder names, addresses of things (URLs, paths, emails), code, and the
// short labels of a form. This follows the field rules of Chrome's "Help me write" (no single-line
// inputs) and Grammarly (textarea and rich editors, a field at least 38px tall), and Apple's rule that
// what you ask for always works: an explicit invoke (a hotkey, a menu) helps in any field but a
// secret or an opted-out one. A page or app opts out with Scribe's marker or the ones other writing
// tools honour (OPT_OUT_ATTRIBUTES).

/** What a surface knows about the focused field. Every text property is optional. */
export interface FieldFacts {
  /** textarea, a single-line input, a rich editor (contenteditable), or a native control. */
  readonly kind: 'textarea' | 'input' | 'rich' | 'native-multiline' | 'native-single-line'
  /** The input's type attribute, for kind 'input'. */
  readonly inputType?: string
  /** The autocomplete attribute (web) or the content type (native), lower-cased or not. */
  readonly autocomplete?: string
  /** name, id, aria-label, placeholder, label text, AX description/title: anything that names it. */
  readonly labels?: readonly string[]
  /** ARIA role or the native role/subrole (AXSearchField, AXComboBox, AXSecureTextField…). */
  readonly role?: string
  /** True inside a code editor, terminal, spreadsheet grid or other non-prose host. */
  readonly inCodeOrGrid?: boolean
  /** True inside a search region (role=search, a toolbar search). */
  readonly inSearch?: boolean
  /** A writing-tool opt-out the page or app set (OPT_OUT_ATTRIBUTES): refuses even an invoke. */
  readonly optedOut?: boolean
  /** The browser's marks or suggestions are off (QUIET_ATTRIBUTES): no automatic help. */
  readonly suggestionsOff?: boolean
  readonly readOnly?: boolean
  /** The field's size on screen, where the surface knows it. */
  readonly size?: { readonly width: number; readonly height: number }
  /** The field offers completions (aria-autocomplete, a combobox). On one line it is a picker; in a
   *  multi-line box it is a composer's @-mention or emoji list, which stays prose. */
  readonly inPicker?: boolean
  /** The field sits in a heading (a Notion page title, a Trello card title): a title, not prose. */
  readonly inHeading?: boolean
}

/** Attributes (on the field or an ancestor) that switch every writing tool off, Scribe included:
 *  even an explicit invoke is refused (optedOut). */
export const OPT_OUT_ATTRIBUTES: readonly (readonly [string, string])[] = [
  ['data-scribe', 'off'],
  ['data-gramm', 'false'],
  ['data-gramm_editor', 'false'],
  ['data-enable-grammarly', 'false'],
  ['data-lt-active', 'false']
]

/** The web's signal to writing assistants (writingsuggestions="false"): it stops Scribe's automatic
 *  help but not an explicit invoke (suggestionsOff). spellcheck="false" is not one of them: apps set
 *  it on their own composers to hide the browser's red lines, and Grammarly ignores it too. */
export const QUIET_ATTRIBUTES: readonly (readonly [string, string])[] = [['writingsuggestions', 'false']]

/** Label words that name a secret: refused even when the person asks. */
const SECRET_LABEL =
  /(?:^|[^a-z])(?:password|passcode|pin|otp|one ?time|2fa|totp|cvc|cvv|card|iban|ssn|api ?key|token|secret)s?(?:[^a-z]|$)/i

/** Smaller than this is a field, not a place to write (Grammarly's threshold is 38px tall). */
const MIN_HEIGHT = 38

/** Input types that never hold prose. Only text (or no type) can. */
const PROSE_INPUT_TYPES = new Set(['text', ''])

/** autocomplete tokens for secrets and form data (HTML autofill field names). */
const FORM_DATA_AUTOCOMPLETE =
  /\b(?:cc-[\w-]+|one-time-code|current-password|new-password|username|name|honorific-prefix|given-name|additional-name|family-name|honorific-suffix|nickname|organization|organization-title|street-address|address-line\d|address-level\d|country|country-name|postal-code|bday[\w-]*|sex|tel[\w-]*|email|impp|url|photo|transaction-[\w-]+|language)\b/i

/** Roles that hold a query or a pick from a list, or a secret. */
const NON_PROSE_ROLE =
  /^(?:searchbox|combobox|spinbutton|AXSearchField|AXComboBox|AXSecureTextField|AXPopUpButton|search)$/i

/** Label words that name form data, secrets, queries, names of things and addresses of things. */
const NON_PROSE_LABEL = new RegExp(
  '(?:^|[^a-z])(?:' +
    [
      // secrets
      'password', 'passcode', 'pin', 'otp', 'one.?time', '2fa', 'totp', 'cvc', 'cvv', 'card', 'iban', 'ssn',
      'api.?key', 'token', 'secret',
      // people and places in a form
      'first.?name', 'last.?name', 'full.?name', 'given.?name', 'family.?name', 'middle.?name', 'surname',
      'user.?name', 'login', 'name', 'nickname', 'company', 'organi[sz]ation', 'job.?title',
      'address', 'street', 'city', 'town', 'state', 'province', 'county', 'region', 'zip', 'post.?code',
      'postal', 'country', 'phone', 'mobile', 'tel', 'fax', 'e.?mail', 'birthday', 'dob', 'date',
      // queries and filters
      'search', 'filter', 'find', 'query', 'lookup', 'jump.?to', 'go.?to',
      // names and addresses of things
      'rename', 'file.?name', 'filename', 'folder', 'directory', 'path', 'url', 'link', 'website',
      'domain', 'host', 'port', 'tag', 'tags', 'label', 'slug', 'key', 'id', 'code', 'command', 'regex',
      'title',
      'version', 'sku', 'amount', 'price', 'quantity', 'number'
    ].join('|') +
    ')s?(?:[^a-z]|$)',
  'i'
)

/** Label words that mark a single-line field as prose: a line a person composes, not a datum. */
const PROSE_LABEL = new RegExp(
  '(?:^|[^a-z])(?:' +
    [
      'subject', 'headline', 'caption', 'summary', 'message', 'comment', 'reply', 'status',
      'description', 'note', 'post', 'bio', 'tagline', 'feedback', 'question', 'answer', 'body',
      'prompt', 'chat', 'write', 'compose', 'draft'
    ].join('|') +
    ')s?(?:[^a-z]|$)',
  'i'
)

/** "messageBody", "first_name", "code-review.notes" → separate lower-case words. */
const words = (labels: readonly string[]): string =>
  labels
    .join(' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_\-.[\]/:]+/g, ' ')
    .toLowerCase()

const SECRET = /password|one-time-code|cc-|AXSecureTextField/i

/** Why Scribe stays out of a field, or null when it may help there. `invoked`: the person asked
 *  (a hotkey, a menu), so only a secret, an opt-out or a read-only field still says no. */
export function nonProseReason(f: FieldFacts, opts: { invoked?: boolean } = {}): string | null {
  if (f.optedOut) return 'opted out'
  if (f.readOnly) return 'read-only'
  if ((f.kind === 'input' && (f.inputType ?? '').toLowerCase() === 'password') ||
    SECRET.test(`${f.autocomplete ?? ''} ${f.role ?? ''}`) || SECRET_LABEL.test(words(f.labels ?? []))) {
    return 'a secret'
  }
  if (opts.invoked) return null
  if (f.suggestionsOff) return 'suggestions off'
  if (f.inCodeOrGrid) return 'code, terminal or grid'
  const oneLine = f.kind === 'input' || f.kind === 'native-single-line'
  if ((f.inPicker && oneLine) || f.inSearch || (f.role && NON_PROSE_ROLE.test(f.role))) {
    return 'search, list or picker'
  }
  if (f.inHeading) return 'a title'
  if (f.kind === 'input' && !PROSE_INPUT_TYPES.has((f.inputType ?? '').toLowerCase())) {
    return 'not a text input'
  }
  if (f.autocomplete && FORM_DATA_AUTOCOMPLETE.test(f.autocomplete)) return 'form data'

  const named = words(f.labels ?? [])
  // A prose word wins over a data word on the same field ("Message title", "Note for the driver").
  if (PROSE_LABEL.test(named)) return null
  if (NON_PROSE_LABEL.test(named)) return 'form data, a query or a name'
  // A rich editor with no label and no room to write is an inline rename or a chip. A textarea is
  // a place to write at any height: a chat composer starts one row tall and grows.
  // A role=textbox editor declares itself a place to write (Slack, Discord), whatever its height.
  if (f.kind === 'rich' && f.role !== 'textbox' && f.size && f.size.height < MIN_HEIGHT) return 'too small'
  // A single line with nothing saying it is prose is a datum: a rename box, a field in a form.
  if (f.kind === 'input' || f.kind === 'native-single-line') return 'single line'
  return null
}

/** True where Scribe may help: someone is writing sentences there. */
export function isProseField(f: FieldFacts, opts: { invoked?: boolean } = {}): boolean {
  return nonProseReason(f, opts) === null
}
