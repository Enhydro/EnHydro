// The one name a person sees for each feature, on every product: the sidebar, the Pro page, the Home
// cards, the guide and its buttons. Mac's phone showed sync as "Sync devices", "Sync", "Personal Mesh",
// "Your chats, on every device" and "Live sync across your devices" (20 Nov): one feature, one word.
// A line under a name may say what it does; the name itself comes from here.

export const FEATURE_NAMES = {
  chat: 'Chat',
  images: 'Images',
  video: 'Video',
  /** Talking with it and hearing the answer. */
  voiceMode: 'Voice mode',
  /** Speaking instead of typing. */
  dictation: 'Dictation',
  /** Spelling, grammar, rewrites and tone ("Improve" is its action, not its name). */
  scribe: 'Scribe',
  notes: 'Notes',
  /** Your documents, and the chats that use them. */
  projects: 'Projects',
  vault: 'Vault',
  clipboard: 'Clipboard',
  /** Pairing your devices and what moves between them. */
  sync: 'Sync',
  /** Accounts (Google, Microsoft, email, calendar) and MCP servers the assistant can use. */
  connectors: 'Connectors',
  /** The assistant that knows your day and asks before it acts. Ares is its wake word, not its name. */
  assistant: 'Assistant',
  models: 'Models',
  tasks: 'Tasks',
  day: 'Day',
  reflect: 'Reflect',
  replay: 'Replay',
  meetings: 'Meetings',
  actions: 'Actions',
  entities: 'Entities',
  search: 'Search',
  notifications: 'Notifications',
} as const;

export type FeatureNameId = keyof typeof FEATURE_NAMES;
