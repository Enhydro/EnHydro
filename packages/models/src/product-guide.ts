// "What it does for you": the guide both apps open from their info button. One list of what Off
// Grid AI does - on a computer, on a phone and in the browser - feeds each app's guide page and the
// grounding its Ask box answers from, so an answer can never name a feature the page cannot show.
// Each app adds only what is its own: icons, pictures, and the screen a topic opens.

import { FEATURE_NAMES as NAME } from '@offgrid/features'
import { guideFindFlows, guideFlowFacts, type GuideAskOptions } from './guide-howto'

/** The app showing the guide. */
export type GuideSurface = 'desktop' | 'mobile'
/** Where a feature runs. */
export type GuideWhere = 'computer' | 'phone' | 'browser'
/** What a topic offers to someone who does not have it on this device: the page to get it. */
export type GuideGet = 'desktop' | 'mobile' | 'extension'

export interface GuideTopicFacts {
  /** Stable id: the Ask box shows a topic by it, and each app keys its icon, picture and screen by it. */
  id: string
  label: string
  /** A shorter name where the app already says where it runs (on the phone, "Voice mode"). */
  labels?: Partial<Record<GuideSurface, string>>
  tagline: string
  description: string
  highlights: string[]
  /** Words people use for it that its text may not: what the Ask box matches a question on. */
  keywords?: string[]
  where: GuideWhere
  pro: boolean
  /** The group this topic sits in on each app's guide. A surface missing here does not show it. */
  groups: Partial<Record<GuideSurface, string>>
  /** The page to get it, when it lives outside the app showing it. */
  get?: GuideGet
}

export const GUIDE_LINKS: Record<GuideGet, string> = {
  desktop: 'https://getoffgridai.co/desktop',
  mobile: 'https://getoffgridai.co/mobile',
  extension: 'https://chromewebstore.google.com/detail/off-grid-ai/mohdjadebdkpineabaglhbeepcehahkd'
}

/** The phone's groups, in page order. The desktop's own groups come from its Pro catalog, plus
 * `beyond` for the phone and the browser. */
export const MOBILE_GUIDE_GROUPS = [
  { id: 'create', title: 'Chat and create' },
  { id: 'write', title: 'Write and keep' },
  { id: 'connect', title: 'Your devices and tools' },
  { id: 'beyond', title: 'On your computer and browser' }
] as const

export const DESKTOP_BEYOND_GROUP = { id: 'beyond', title: 'On your phone and browser' } as const

/**
 * A question to start from, and its answer built from the topics below. A starter never goes to
 * the model: the answer is instant, right every time, and there with no model downloaded.
 */
interface GuideStarter {
  question: string
  /** Opening words ("{free}" names what is free on this device), or a topic whose description and
   * highlights open the answer. */
  intro: string | { topic: string }
  /** Steps, said in order, before the pictures. */
  steps?: string[]
  /** Topics shown as pictures, in order; "pro-here" is every Pro topic on this device. A topic this
   * app does not show is skipped. */
  show: string[]
  /** One more line naming the rest: these topics, or every Pro topic on this device not shown. */
  also?: { say: string; ids: string[] | 'pro-here' }
  outro?: string[]
}

const PRICE = 'Pro costs $119 once or $7.99 a month and covers up to 5 devices.'

const STARTERS: Record<GuideSurface, GuideStarter[]> = {
  desktop: [
    {
      question: 'What can it do with my meetings?',
      intro: { topic: 'meetings' },
      show: ['meetings', 'entities', 'actions']
    },
    {
      question: 'What works on my phone?',
      intro: { topic: 'phone' },
      show: ['phone', 'phone-voice', 'phone-video']
    },
    {
      question: 'How do I fix my writing in any app?',
      intro: { topic: 'scribe' },
      show: ['scribe']
    },
    {
      question: 'What does the browser extension do?',
      intro: { topic: 'extension' },
      show: ['extension', 'extension-vault']
    }
  ],
  mobile: [
    {
      question: 'What works without internet?',
      intro:
        'Once a model is downloaded, these run on this phone with no internet, even in airplane mode:',
      show: ['phone-chat', 'phone-voice', 'phone-images'],
      also: {
        say: 'Also offline:',
        ids: [
          'phone-vision',
          'phone-speech',
          'phone-documents',
          'phone-notes',
          'phone-improve',
          'phone-vault'
        ]
      },
      outro: ['Downloading a model needs internet once.']
    },
    {
      question: 'How do I make a picture?',
      intro: 'The phone draws it, with no internet.',
      steps: [
        'Open Models and download an image model.',
        'In a chat, ask for a picture, like “a lighthouse at dusk”.',
        'Pick a style, or let it choose.'
      ],
      show: ['phone-images', 'phone-models']
    },
    {
      question: 'What does Pro add on my phone?',
      intro: 'Free on this phone: {free}. Pro adds:',
      show: ['pro-here'],
      outro: [
        'On your computer, Pro also writes up your meetings and finds anything that was on your screen.',
        PRICE
      ]
    },
    {
      question: 'What can my computer add?',
      intro: { topic: 'computer' },
      show: ['computer', 'extension']
    }
  ]
}

/** Questions to start from, in each app's words. */
export const GUIDE_STARTERS: Record<GuideSurface, string[]> = {
  desktop: STARTERS.desktop.map((s) => s.question),
  mobile: STARTERS.mobile.map((s) => s.question)
}

/** A few topics worth a first look, shown under the Ask box before anything is asked. */
export const GUIDE_FIRST_LOOK: Record<GuideSurface, string[]> = {
  desktop: ['scribe', 'notes', 'explore', 'meetings', 'phone', 'extension'],
  mobile: ['phone-chat', 'phone-voice', 'phone-video', 'computer']
}

/** Where a topic runs, said from the device showing it. */
export function guideWhereLabel(surface: GuideSurface, where: GuideWhere): string {
  if (where === 'browser') return 'Browser'
  if (surface === 'desktop') return where === 'computer' ? 'This computer' : 'Phone'
  return where === 'phone' ? 'This phone' : 'Computer'
}

const phoneGroup = (mobile: string, onDesktop = false): GuideTopicFacts['groups'] =>
  onDesktop ? { mobile, desktop: 'beyond' } : { mobile }

export const GUIDE_TOPICS: GuideTopicFacts[] = [
  // ── The computer's free core. Only the desktop shows these; its Pro features come from its own catalog.
  {
    id: 'chat',
    keywords: ['ask', 'question', 'offline', 'private'],
    label: NAME.chat,
    tagline: 'A private AI that runs on this computer.',
    description:
      'Chat with open models like Qwen, Llama, Gemma and Phi. They download once and run here, so your questions never go to an AI company. Works offline.',
    highlights: [
      'Attach files, images and screenshots',
      `${NAME.voiceMode}: talk, and hear the answer`,
      'Search the web when you allow it'
    ],
    where: 'computer',
    pro: false,
    groups: { desktop: 'work' }
  },
  {
    id: 'images',
    keywords: ['image', 'picture', 'photo', 'draw', 'art'],
    label: NAME.images,
    tagline: 'Make pictures from a sentence.',
    description:
      'Ask for an image in chat and it is drawn on this computer with Stable Diffusion. No cloud GPU and no upload.',
    highlights: ['Styles to pick from', 'Runs on your own graphics chip', 'Free'],
    where: 'computer',
    pro: false,
    groups: { desktop: 'create' }
  },
  {
    id: 'models',
    keywords: ['model', 'download', 'ollama', 'lm studio', 'server'],
    label: NAME.models,
    tagline: 'Pick the AI that fits your computer.',
    description:
      'Download chat, vision, voice and image models in one click. Off Grid AI picks the size that fits your memory, or you can connect your own Ollama or LM Studio server.',
    highlights: [
      'Sized for your computer',
      'Vision models read images',
      'Remote servers over your network'
    ],
    where: 'computer',
    pro: false,
    groups: { desktop: 'private' }
  },
  {
    id: 'projects',
    keywords: ['document', 'file', 'pdf', 'rag', 'knowledge'],
    label: NAME.projects,
    tagline: 'Chat with your own documents.',
    description:
      'Put files in a project and ask about them. The documents are indexed on this computer and answers point back to the page they came from.',
    highlights: ['PDFs, docs and notes', 'Answers cite their source', 'Stays on this computer'],
    where: 'computer',
    pro: false,
    groups: { desktop: 'work' }
  },
  {
    id: 'connectors',
    keywords: ['mcp', 'tool', 'integration', 'app'],
    label: NAME.connectors,
    tagline: 'Bring your tools into chat.',
    description:
      'Connect tools and MCP servers so the assistant can read and act in the apps you already use, with your approval.',
    highlights: ['MCP servers', 'You approve each action', 'Free'],
    where: 'computer',
    pro: false,
    groups: { desktop: 'work' }
  },

  // ── The computer, as the phone sees it: one topic for everything the desktop app adds.
  {
    id: 'computer',
    keywords: ['desktop', 'mac', 'windows', 'linux', 'laptop', 'meeting', 'screen'],
    label: 'Off Grid AI on your computer',
    tagline: 'Bigger models, meetings and your whole screen.',
    description:
      'The desktop app runs bigger models on your computer. With Pro it writes up your meetings, finds anything that was on your screen, types what you say in any app, and keeps everything you copy. Paired, your phone uses its models.',
    highlights: [
      'Free to download',
      'Your phone uses its bigger models',
      'Meetings written up for you (Pro)',
      'Find anything that was on your screen (Pro)'
    ],
    where: 'computer',
    pro: false,
    groups: { mobile: 'beyond' },
    get: 'desktop'
  },

  // ── The phone.
  {
    id: 'phone',
    keywords: ['mobile', 'iphone', 'android'],
    label: 'Off Grid AI on your phone',
    tagline: 'The same private AI on iPhone and Android.',
    description:
      'Chat, images, vision and documents run on the phone itself, even in airplane mode. With Pro the phone gets hands-free voice, Notes, Vault and Video, and pairs with your computer.',
    highlights: [
      'Free on the App Store and Google Play',
      'iPhone 12 or Android with 4 GB RAM and up',
      'Pair with your computer to share chats, notes and your Vault',
      'Improve text in any app from its text menu or Share (Pro)'
    ],
    where: 'phone',
    pro: false,
    groups: { desktop: 'beyond' },
    get: 'mobile'
  },
  {
    id: 'phone-chat',
    keywords: ['ask', 'question', 'offline', 'airplane', 'private'],
    label: NAME.chat,
    tagline: 'A private AI that runs on this phone.',
    description:
      'Chat with open models like Qwen, Llama and Gemma. They download once and run on the phone, so your questions never go to an AI company. Works in airplane mode.',
    highlights: ['Works offline', 'Attach photos and files', 'Copy or retry any answer'],
    where: 'phone',
    pro: false,
    groups: phoneGroup('create')
  },
  {
    id: 'phone-images',
    keywords: ['image', 'picture', 'photo', 'draw', 'art'],
    label: NAME.images,
    tagline: 'Describe a picture and watch it appear.',
    description:
      'Ask for an image in chat and the phone draws it, with no internet. Pick a style, or let it choose.',
    highlights: ['Made on this phone', 'Styles to pick from', 'Free'],
    where: 'phone',
    pro: false,
    groups: phoneGroup('create')
  },
  {
    id: 'phone-vision',
    keywords: ['photo', 'camera', 'screenshot', 'see', 'image'],
    label: 'Vision',
    tagline: 'Ask about a photo.',
    description:
      'Attach a photo or a screenshot and ask what is in it. A vision model reads it on the phone; the photo never leaves it.',
    highlights: ['Photos and screenshots', 'Read on the phone', 'Free'],
    where: 'phone',
    pro: false,
    groups: phoneGroup('create')
  },
  {
    id: 'phone-speech',
    keywords: ['dictate', 'dictation', 'transcribe', 'microphone', 'mic', 'speak', 'voice'],
    label: NAME.dictation,
    tagline: 'Talk instead of typing.',
    description:
      'Tap the mic and talk. The phone writes down what you say, right here, with no internet.',
    highlights: ['Transcribed on the phone', 'Works offline', 'Free'],
    where: 'phone',
    pro: false,
    groups: phoneGroup('create')
  },
  {
    id: 'phone-documents',
    keywords: ['document', 'file', 'pdf', 'knowledge'],
    label: NAME.projects,
    tagline: 'Ask your own files.',
    description:
      'Add a PDF or a document to a project, then ask about it. The file is read on the phone and answers come from it.',
    highlights: ['PDFs and documents', 'Read on the phone', 'Free'],
    where: 'phone',
    pro: false,
    groups: phoneGroup('create')
  },
  {
    id: 'phone-voice',
    keywords: ['voice', 'speak', 'speech', 'tts', 'read aloud', 'out loud', 'hands-free', 'talk'],
    label: `${NAME.voiceMode} on the phone`,
    labels: { mobile: NAME.voiceMode },
    tagline: 'Talk hands-free. It answers out loud.',
    description:
      'Tap once and talk. The phone transcribes you, answers, and reads the answer back in the voice you pick. All of it on the phone.',
    highlights: ['Pick a voice', 'Works offline', 'Part of Pro'],
    where: 'phone',
    pro: true,
    groups: phoneGroup('create', true),
    get: 'mobile'
  },
  {
    id: 'phone-video',
    keywords: ['video', 'film', 'movie', 'clip', 'animate'],
    label: `${NAME.video} on the phone`,
    labels: { mobile: NAME.video },
    tagline: 'One sentence becomes a short clip.',
    description:
      'Type a line or pick a photo and the phone makes a short film. It can also send the work to your computer when the phone is slower.',
    highlights: [
      'Made on your phone or your computer',
      'Every film carries an AI label',
      'Part of Pro'
    ],
    where: 'phone',
    pro: true,
    groups: phoneGroup('create', true),
    get: 'mobile'
  },
  {
    id: 'phone-notes',
    keywords: ['note', 'write', 'journal'],
    label: NAME.notes,
    tagline: 'Notes that stay on your phone.',
    description:
      'Write in folders, add headings and lists with /, and ask for help rewriting a paragraph. Notes stay on the phone, and travel to your computer when they are paired.',
    highlights: ['Folders and / blocks', 'Help rewriting', 'Part of Pro'],
    where: 'phone',
    pro: true,
    groups: phoneGroup('write')
  },
  {
    id: 'phone-improve',
    keywords: ['grammar', 'spelling', 'writing', 'rewrite', 'fix', 'tone'],
    label: NAME.scribe,
    tagline: 'Clearer writing, here and in any app.',
    description:
      'Scribe underlines spelling and grammar as you type and fixes them in one tap. Select text in any app and pick Improve (from Share on iPhone): it comes back clearer, ready to paste. All of it is read on the phone.',
    highlights: ['Fixes as you type', "Improve from any app's text menu or Share", 'Part of Pro'],
    where: 'phone',
    pro: true,
    groups: phoneGroup('write')
  },
  {
    id: 'phone-vault',
    keywords: ['password', 'login', 'secret', 'encrypt'],
    label: NAME.vault,
    tagline: 'Your passwords, locked on this phone.',
    description:
      'Keep logins and private notes encrypted on the phone. Open it with your face or fingerprint. Paired, it stays the same on your computer.',
    highlights: ['Encrypted on the phone', 'Face or fingerprint', 'Part of Pro'],
    where: 'phone',
    pro: true,
    groups: phoneGroup('write')
  },
  {
    id: 'phone-clipboard',
    keywords: ['clipboard', 'copy', 'paste'],
    label: NAME.clipboard,
    tagline: 'What you copy on one device is ready on the next.',
    description:
      'Copy on your computer and paste on your phone, or the other way round, between your paired devices.',
    highlights: ['Between paired devices', 'Part of Pro'],
    where: 'phone',
    pro: true,
    groups: phoneGroup('connect')
  },
  {
    id: 'phone-sync',
    keywords: ['sync', 'pair', 'devices', 'backup', 'computer'],
    label: NAME.sync,
    tagline: 'Start on your computer, finish here.',
    description:
      'Pair the phone with your computer and your chats, projects, files, models and copied text stay current on both. They travel between your own devices only.',
    highlights: ['Device to device', 'Chats, projects, files and models', 'Part of Pro'],
    where: 'phone',
    pro: true,
    groups: phoneGroup('connect')
  },
  {
    id: 'phone-tools',
    keywords: ['mcp', 'tool', 'email', 'integration', 'app'],
    label: NAME.connectors,
    tagline: 'Your email, calendar and apps, in your chats.',
    description:
      'Connect MCP servers, your email and your calendar, and the assistant can read and act in them. It drafts; you check and send.',
    highlights: ['MCP servers', 'You approve each action', 'Part of Pro'],
    where: 'phone',
    pro: true,
    groups: phoneGroup('connect')
  },
  {
    id: 'phone-models',
    keywords: [
      'model',
      'download',
      'server',
      'ollama',
      'gpu',
      'faster',
      'speed',
      'slow',
      'hardware'
    ],
    label: NAME.models,
    tagline: 'Pick the AI that fits your phone.',
    description:
      "Download chat, vision, image and voice models sized for your phone's memory. Or use the bigger models on your computer or your own server over your network. For faster answers, run the model on the phone's GPU: Settings, then Model settings, then General, then Text model hardware, then GPU.",
    highlights: [
      'Sized for your phone',
      'GPU for faster answers',
      'Remote servers over your network',
      'Free'
    ],
    where: 'phone',
    pro: false,
    groups: phoneGroup('connect')
  },

  // ── The browser.
  {
    id: 'extension',
    keywords: ['chrome', 'firefox', 'browser', 'extension', 'agent', 'automate'],
    label: 'Browser extension',
    tagline: 'Tasks in your own signed-in browser.',
    description:
      'Add Off Grid AI to Chrome or Firefox. It uses the models on your computer, so pages stay there. Watch it plan and click; pause, stop or take over at any time.',
    // The panel opens only once paired with a computer that has Pro (browser-extension
    // src/sidepanel/panel-gate.ts, src/background/requests.ts): it is a Pro feature, all of it.
    highlights: [
      'Pairs with Off Grid AI Desktop on this computer',
      'Chat, page summaries, tasks and Vault',
      'Codes, card numbers and CAPTCHAs are refused',
      'Part of Pro'
    ],
    where: 'browser',
    pro: true,
    groups: { desktop: 'beyond', mobile: 'beyond' },
    get: 'extension'
  },
  {
    id: 'extension-vault',
    keywords: ['password', 'login', 'autofill', 'fill'],
    label: `${NAME.vault} in the browser`,
    tagline: 'Your logins, in the sign-in field.',
    description:
      'Saved logins fill from your encrypted Vault on your computer. Nothing goes to a password company.',
    highlights: ['Fills on the right site only', 'Encrypted on your computer', 'Part of Pro'],
    where: 'browser',
    pro: true,
    groups: { desktop: 'beyond' },
    get: 'extension'
  }
]

/** The topics one app's guide shows, each with the group it sits in and the name it goes by there. */
export function guideTopicsFor(surface: GuideSurface): Array<GuideTopicFacts & { group: string }> {
  return GUIDE_TOPICS.flatMap((t) => {
    const group = t.groups[surface]
    return group ? [{ ...t, group, label: t.labels?.[surface] ?? t.label }] : []
  })
}

type FactsForPrompt = Pick<
  GuideTopicFacts,
  'id' | 'label' | 'tagline' | 'description' | 'highlights' | 'where' | 'pro'
> & {
  keywords?: string[]
}

// A small model's markers drift: one bracket instead of two, spaces, capitals, an "id:" before the
// id, underscores for hyphens ("[[show:id:settings_storage]]", LFM on Android, 18 Nov). All count.
const SHOW = /\[{1,2}\s*show\s*:\s*(?:id\s*:\s*)?([a-z0-9_-]+)\s*\]{1,2}/gi
/** A flow to pick from a short list: "[[pick:delete-chat-swipe|Delete a chat from the list]]". */
const PICK = /\[\[pick:([a-z0-9-]+)\|([^\]]+)\]\]/gi
/** A follow-up offered under an answer: "[[next:phone-add-computer|Not on the same Wi-Fi? …]]". */
const NEXT = /\[\[next:([a-z0-9-]+)\|([^\]]+)\]\]/gi
/** Which flow an answer showed, for the next question's `after`; never shown. */
const FLOW = /\[\[flow:([a-z0-9-]+)\]\]/gi
/** A card, a pick, a follow-up or a flow id, in the order they come. */
const MARKER = new RegExp(`${SHOW.source}|${PICK.source}|${NEXT.source}|${FLOW.source}`, 'gi')
// A bullet or list number left with nothing after its marker was taken out.
const EMPTY_ITEM = /^\s*(?:[-*•]|\d+[.)])\s*$/gm

/** The topic a marker means: its id, or the id with words a small model added at the end
 * ("phone-vault-pro" is phone-vault). */
function topicFor<T extends { id: string }>(byId: Map<string, T>, raw: string): T | undefined {
  const parts = raw.toLowerCase().replace(/_/g, '-').split('-')
  for (let n = parts.length; n > 0; n -= 1) {
    const topic = byId.get(parts.slice(0, n).join('-'))
    if (topic) return topic
  }
  return undefined
}

// A small model copies a topic's id from its facts into the text: "Voice mode (id: phone-voice)",
// "the Vault (phone-vault)". A bracketed id is taken out only when it names a topic, so "(hands-free)"
// stays.
const ID_NOTE = /\s*\(\s*(?:id\s*:\s*)?([a-z0-9-]+)\s*\)/gi

const tidy = (text: string, ids: Set<string>): string =>
  text
    .replace(ID_NOTE, (note, id: string) =>
      ids.has(id.toLowerCase()) || /^\s*\(\s*id\s*:/i.test(note) ? '' : note
    )
    .replace(EMPTY_ITEM, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

// ── Picking the topics a question is about. The whole list is too much for a small phone model to
// read well: it rewords everything and answers loosely. Sent only the few topics that match, it
// answers the question asked.

const STOP = new Set(
  "the and for with what how can does do did you your this that there are is was it its can't cant my me our off grid app use using get make want need about from into have has will would could should when where which who why any all".split(
    ' '
  )
)

/** Words of a text, lower case, a plural "s" and "-ing" folded so "passwords" meets "password". */
function terms(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !STOP.has(w))
    .map((w) => (w.length > 5 ? w.replace(/ing$/, '') : w).replace(/(?<!s)s$/, ''))
    .filter((w) => w.length > 2)
}

function score(query: Set<string>, t: FactsForPrompt): number {
  const weigh = (text: string, w: number): number =>
    terms(text).filter((x) => query.has(x)).length * w
  return (
    weigh(t.label, 4) +
    weigh((t.keywords ?? []).join(' '), 4) +
    weigh(t.tagline, 2) +
    weigh([t.description, ...t.highlights].join(' '), 1)
  )
}

const PRO_QUESTION = /\b(pro|paid|pay|price|cost|buy|upgrade|subscri|licen[cs]e|free)\w*/i

type Turn = { role: 'user' | 'assistant'; content: string }

/**
 * The topics a conversation is about, best first, at most `max`. The latest question leads; an
 * earlier one helps a follow-up like "and on my phone?", and topics the last answer showed stay in
 * play for "tell me more". None match: every topic, so nothing is lost.
 */
export function guideRelevantTopics<T extends FactsForPrompt>(
  history: Turn[],
  topics: T[],
  max = 5
): T[] {
  const asked = history.filter((t) => t.role === 'user').map((t) => t.content)
  const lastAnswer = [...history].reverse().find((t) => t.role === 'assistant')?.content ?? ''
  const shownBefore = new Set([...lastAnswer.matchAll(SHOW)].map((m) => m[1]!.toLowerCase()))
  const rank = (text: string): Array<{ t: T; s: number }> => {
    const query = new Set(terms(text))
    return topics
      .map((t) => ({ t, s: score(query, t) + (shownBefore.has(t.id) ? 2 : 0) }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s)
  }
  let ranked = rank(asked.at(-1) ?? '')
  if (ranked.length === 0 || ranked[0]!.s < 3) ranked = rank(asked.slice(-2).join(' '))
  if (ranked.length === 0) return topics
  const top = ranked[0]!.s
  return ranked
    .filter((r) => r.s * 3 >= top)
    .slice(0, max)
    .map((r) => r.t)
}

/** The grounding the local model answers from: the given topics, nothing else. */
export function guideSystemPrompt(
  surface: GuideSurface,
  topics: FactsForPrompt[],
  options: { pro?: boolean } = {}
): string {
  const facts = topics
    .map(
      (t) =>
        `- id: ${t.id} | ${t.label} | ${guideWhereLabel(surface, t.where)} | ${t.pro ? 'Pro' : 'Free'}\n  ${t.tagline} ${t.description}\n  ${t.highlights.join('; ')}`
    )
    .join('\n')
  const scope =
    surface === 'desktop'
      ? 'this desktop app, the phone app and the browser extension'
      : 'this phone app, the desktop app for computers and the browser extension'
  const device = surface === 'desktop' ? 'computer' : 'phone'
  return [
    `You are the guide inside Off Grid AI, a private AI app that runs on the ${device} and other devices people already own.`,
    `Answer questions about what Off Grid AI can do: ${scope}.`,
    'Use only the facts below. If the answer is not in them, say you do not know and suggest the website getoffgridai.co.',
    // A small phone model asked "how" invented install steps and called a free feature Pro (iPhone,
    // Qwen 3.5 0.8B, 17 Nov): every rule here holds it to the facts and keeps it short.
    'Answer the question in the first sentence. Then at most three short, plain bullets. Under 80 words in all.',
    'Give steps only when the facts say them. Never invent menus, buttons, downloads or installs.',
    'Call a feature Pro only when its fact says Pro. Every other feature is free.',
    "After each feature you talk about, add a line with exactly [[show:<id>]] using its id from the list, so the app shows its picture card. The card already shows the feature's name and tagline: do not repeat them, say what it does for the person. Show at most three.",
    '',
    ...(options.pro ? [guideProSummary(surface, topics), ''] : [PRICE, '']),
    'Facts:',
    facts
  ].join('\n')
}

/**
 * The grounding for this conversation: only the topics it is about, so a small model answers the
 * question asked instead of rewording the whole list. A question about Pro or price gets every
 * topic and the Pro summary, since it is about all of them.
 */
export function guideGrounding(
  surface: GuideSurface,
  topics: FactsForPrompt[],
  history: Turn[],
  options: GuideAskOptions = {}
): string {
  const question = [...history].reverse().find((t) => t.role === 'user')?.content ?? ''
  if (PRO_QUESTION.test(question)) return guideSystemPrompt(surface, topics, { pro: true })
  // The checked flows closest to the question, with their topics' cards, so a "how" is answered
  // from the app's real steps.
  const found = guideFindFlows(surface, question, options)
  // By meaning: the flows close to the question; by words alone: those that say much of it.
  const flows = found.filter((m) =>
    m.meaning !== undefined ? m.meaning >= 0.5 : m.coverage >= 0.5 && m.score * 2 >= found[0]!.score
  )
  const relevant = guideRelevantTopics(history, topics)
  const flowTopics = topics.filter(
    (t) => flows.some((m) => m.item.topic === t.id) && !relevant.includes(t)
  )
  const prompt = guideSystemPrompt(surface, [...flowTopics, ...relevant])
  return flows.length > 0 ? `${prompt}\n\n${guideFlowFacts(surface, flows)}` : prompt
}

/**
 * What Pro adds, said outright: a small model asked "what does Pro add?" cannot gather it from the
 * scattered facts and answers "it is all free" (phone, 2026-11-17). Built from the topics marked
 * Pro, plus a free topic's highlights marked "(Pro)", so it can never list something the page
 * does not show.
 */
export function guideProSummary(surface: GuideSurface, topics: FactsForPrompt[]): string {
  const lines = new Map<string, string[]>()
  const add = (where: GuideWhere, line: string): void => {
    const label = guideWhereLabel(surface, where)
    lines.set(label, [...(lines.get(label) ?? []), line])
  }
  for (const t of topics) {
    if (t.pro) add(t.where, `- ${t.label}: ${t.tagline} [[show:${t.id}]]`)
    else
      for (const h of t.highlights)
        if (h.endsWith('(Pro)'))
          add(t.where, `- ${h.slice(0, -'(Pro)'.length).trimEnd()} [[show:${t.id}]]`)
  }
  const free = topics.filter(
    (t) => !t.pro && t.where === (surface === 'desktop' ? 'computer' : 'phone')
  )
  return [
    'Off Grid AI is free to use. Pro adds more. When asked what Pro adds, name these:',
    // This device first: on the phone, what the phone gains leads.
    ...[...lines]
      .sort(([a], [b]) => Number(b.startsWith('This')) - Number(a.startsWith('This')))
      .flatMap(([where, items]) => [`${where}:`, ...items]),
    `Free on this ${surface === 'desktop' ? 'computer' : 'phone'}: ${free.map((t) => t.label).join(', ')}.`,
    PRICE
  ].join('\n')
}

/**
 * The answer to a starter question, built from the topics this app shows, with [[show:id]] markers
 * like a model's answer. Null for any other question, or a starter whose topics this app lacks
 * (a feature not on this platform): the model answers those.
 */
export function guideStarterAnswer(
  surface: GuideSurface,
  question: string,
  topics: Array<
    Pick<GuideTopicFacts, 'id' | 'label' | 'description' | 'highlights' | 'where' | 'pro'>
  >
): string | null {
  const asked = question.trim().toLowerCase()
  const starter = STARTERS[surface].find((s) => s.question.toLowerCase() === asked)
  if (!starter) return null
  const byId = new Map(topics.map((t) => [t.id, t]))
  const here = surface === 'desktop' ? 'computer' : 'phone'
  const show = starter.show
    .flatMap((id) =>
      id === 'pro-here' ? topics.filter((t) => t.pro && t.where === here).map((t) => t.id) : [id]
    )
    .filter((id) => byId.has(id))
  if (show.length === 0) return null
  let intro: string[]
  if (typeof starter.intro === 'string') {
    const free = topics
      .filter((t) => !t.pro && t.where === here)
      .map((t, i) => (i === 0 ? t.label : t.label.toLowerCase()))
    intro = [
      starter.intro.replace(
        '{free}',
        free.length > 1 ? `${free.slice(0, -1).join(', ')} and ${free.at(-1)}` : free.join('')
      )
    ]
  } else {
    const topic = byId.get(starter.intro.topic)
    if (!topic) return null
    intro = [topic.description, ...topic.highlights.map((h) => `- ${h}`)]
  }
  const rest = starter.also
    ? (starter.also.ids === 'pro-here'
        ? topics.filter((t) => t.pro && t.where === here).map((t) => t.id)
        : starter.also.ids
      )
        .filter((id) => byId.has(id) && !show.includes(id))
        .map((id) => byId.get(id)!.label)
    : []
  return [
    intro.join('\n'),
    ...(starter.steps ? [starter.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')] : []),
    show.map((id) => `[[show:${id}]]`).join('\n'),
    ...(rest.length > 0 && starter.also
      ? [[starter.also.say, ...rest.map((label) => `- ${label}`)].join('\n')]
      : []),
    ...(starter.outro ?? [])
  ].join('\n\n')
}

/** A flow the person can pick: tapping it shows that flow's steps (guideFlowAnswerById). */
export interface GuidePick {
  id: string
  label: string
}

export type GuideAnswerPart<T> =
  | { kind: 'text'; text: string }
  | { kind: 'topic'; topic: T }
  | { kind: 'pick'; pick: GuidePick }
  | { kind: 'next'; next: GuidePick }

/**
 * Splits an answer into text and the topics it asked to show. A model that forgets the markers
 * still gets pictures: the topics it names, at most three. A model is asked for three cards; a
 * starter's answer may show more (every Pro feature), so the cap is `max`.
 */
export function guideAnswerParts<T extends { id: string; label: string }>(
  raw: string,
  topics: T[],
  max = 8
): GuideAnswerPart<T>[] {
  // A model asked not to think can still open with an empty reasoning block (Qwen on the phone,
  // 2026-11-17). Same pattern as stripThinking in @offgrid/writing, which this package cannot import.
  // Some open the reasoning with no tag and only close it: what comes before a lone </think> is
  // reasoning too (LFM on Android, 18 Nov), and no think tag is ever shown.
  const answer = raw
    .replace(/^\s*<(?:ifm\|)?think>[\s\S]*?(?:<\/(?:ifm\|)?think>\s*|$)/i, '')
    .replace(/^[\s\S]*?<\/(?:ifm\|)?think>\s*(?=\S)/i, '')
    .replace(/<\/?(?:ifm\|)?think>/gi, '')
  const byId = new Map(topics.map((t) => [t.id, t]))
  const ids = new Set(byId.keys())
  const parts: GuideAnswerPart<T>[] = []
  const shown = new Set<string>()
  let cursor = 0
  for (const match of answer.matchAll(MARKER)) {
    const text = tidy(answer.slice(cursor, match.index), ids)
    if (text) parts.push({ kind: 'text', text })
    cursor = (match.index ?? 0) + match[0].length
    if (match[2]) {
      parts.push({ kind: 'pick', pick: { id: match[2], label: match[3]!.trim() } })
      continue
    }
    if (match[4]) {
      parts.push({ kind: 'next', next: { id: match[4], label: match[5]!.trim() } })
      continue
    }
    if (match[6]) continue
    const topic = topicFor(byId, match[1]!)
    if (topic && !shown.has(topic.id) && shown.size < max) {
      shown.add(topic.id)
      parts.push({ kind: 'topic', topic })
    }
  }
  const rest = tidy(answer.slice(cursor), ids)
  if (rest) parts.push({ kind: 'text', text: rest })
  if (shown.size > 0 || parts.some((p) => p.kind === 'pick' || p.kind === 'next')) return parts
  const lower = answer.toLowerCase()
  const named = topics
    .filter((t) => lower.includes(t.label.toLowerCase()))
    .sort((a, b) => b.label.length - a.label.length)
    .slice(0, 3)
  return [...parts, ...named.map((topic) => ({ kind: 'topic' as const, topic }))]
}

export type GuideAnswerBlock<T> =
  | { kind: 'text'; text: string }
  | { kind: 'topics'; topics: T[] }
  | { kind: 'picks'; picks: GuidePick[] }
  | { kind: 'nexts'; nexts: GuidePick[] }

/** An answer's parts with cards that follow one another put together: one card shows on its own
 * with its picture, several as a grid. */
export function guideAnswerBlocks<T>(parts: GuideAnswerPart<T>[]): GuideAnswerBlock<T>[] {
  const blocks: GuideAnswerBlock<T>[] = []
  for (const part of parts) {
    const last = blocks.at(-1)
    if (part.kind === 'text') blocks.push(part)
    else if (part.kind === 'pick') {
      if (last?.kind === 'picks') last.picks.push(part.pick)
      else blocks.push({ kind: 'picks', picks: [part.pick] })
    } else if (part.kind === 'next') {
      if (last?.kind === 'nexts') last.nexts.push(part.next)
      else blocks.push({ kind: 'nexts', nexts: [part.next] })
    } else if (last?.kind === 'topics') last.topics.push(part.topic)
    else blocks.push({ kind: 'topics', topics: [part.topic] })
  }
  return blocks
}

/** How long a card counts for while an answer types out, in characters: it appears after a short beat. */
const CARD_BEAT = 24

/** How far an answer goes while it types out: its text plus a beat for each set of cards. */
export function guideAnswerLength<T>(blocks: GuideAnswerBlock<T>[]): number {
  return blocks.reduce((n, b) => n + (b.kind === 'text' ? b.text.length : CARD_BEAT), 0)
}

/** How long an answer of `length` takes to type out: quick to start reading, never a wait. */
export function guideTypingMs(length: number): number {
  return Math.min(900, Math.max(250, length * 6))
}

/**
 * An answer typed out to `shown` characters, the same on every app: text cut mid-way, cards
 * appearing in turn once the text before them is done. A cut that leaves bold or code open closes
 * it, so a half-typed "**word" never shows its asterisks.
 */
export function guideAnswerReveal<T>(
  blocks: GuideAnswerBlock<T>[],
  shown: number
): GuideAnswerBlock<T>[] {
  const out: GuideAnswerBlock<T>[] = []
  let left = shown
  for (const block of blocks) {
    if (left <= 0) break
    if (block.kind !== 'text') {
      if (left < CARD_BEAT) break
      out.push(block)
      left -= CARD_BEAT
      continue
    }
    if (left >= block.text.length) {
      out.push(block)
      left -= block.text.length
      continue
    }
    let text = block.text.slice(0, left)
    if (text.endsWith('*') && block.text[left] === '*') text = text.slice(0, -1)
    if ((text.match(/\*\*/g)?.length ?? 0) % 2 === 1) text += '**'
    if ((text.replace(/\*\*/g, '').match(/`/g)?.length ?? 0) % 2 === 1) text += '`'
    out.push({ kind: 'text', text })
    break
  }
  return out
}

/** Strip `[[next:<id>|<label>]]` markers in linear time. */
function stripNextMarkers(text: string): string {
  const prefix = '[[next:'
  const lower = text.toLowerCase()
  let result = ''
  let cursor = 0
  let searchFrom = 0
  while (searchFrom < text.length) {
    const open = lower.indexOf(prefix, searchFrom)
    if (open === -1) break
    let i = open + prefix.length
    while (i < text.length && /[a-z0-9-]/i.test(text[i]!)) i++
    if (i === open + prefix.length || text[i] !== '|') {
      searchFrom = open + prefix.length
      continue
    }
    const labelStart = i + 1
    const closeBracket = text.indexOf(']', labelStart)
    if (closeBracket === -1) break
    if (closeBracket === labelStart || text[closeBracket + 1] !== ']') {
      searchFrom = closeBracket + 1
      continue
    }
    result += text.slice(cursor, open)
    cursor = closeBracket + 2
    searchFrom = cursor
  }
  return result + text.slice(cursor)
}

/** A question left unanswered stays on screen but is not sent: two user turns in a row break
 * models that need user and assistant turns to alternate. Keeps the last `max` turns. */
export function guideTurnsToSend<T extends { role: 'user' | 'assistant' }>(
  history: T[],
  max = 7
): T[] {
  const sent = history.filter(
    (t, i) => t.role !== 'user' || i === history.length - 1 || history[i + 1]?.role === 'assistant'
  )
  // Follow-up chips and flow ids are for the app, not the model: a model shown them copies them.
  return sent.slice(-max).map((t) => {
    const content = (t as { content?: unknown }).content
    return typeof content === 'string' && /\[\[(next|flow):/.test(content)
      ? {
          ...t,
          content: stripNextMarkers(content)
            .replace(FLOW, '')
            .replace(/\n{3,}/g, '\n\n')
            .trim()
        }
      : t
  })
}

/**
 * The guide text the phone shows from data (its picks, the Pro tab): each phone topic's names and line.
 * The app's catalogs list them so they show in its language.
 */
export const GUIDE_I18N_KEYS: string[] = [
  ...new Set(
    GUIDE_TOPICS.filter((topic) => topic.where === 'phone').flatMap((topic) => [
      topic.label,
      ...Object.values(topic.labels ?? {}),
      topic.tagline
    ])
  )
]
