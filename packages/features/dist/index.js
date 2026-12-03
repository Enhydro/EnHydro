"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  DEFAULT_FEATURE_SWITCHES: () => DEFAULT_FEATURE_SWITCHES,
  DEFAULT_PICKS: () => DEFAULT_PICKS,
  DESKTOP_OPEN_URL: () => DESKTOP_OPEN_URL,
  EXTENSION_STORE_NAME: () => EXTENSION_STORE_NAME,
  EXTENSION_STORE_URL: () => EXTENSION_STORE_URL,
  FEATURES: () => FEATURES,
  FEATURE_NAMES: () => FEATURE_NAMES,
  FEATURE_PARTS: () => FEATURE_PARTS,
  FEATURE_SWITCHES: () => FEATURE_SWITCHES,
  I18N_KEYS: () => I18N_KEYS,
  LICENCE_ACTION_LABEL: () => LICENCE_ACTION_LABEL,
  LICENCE_I18N_KEYS: () => LICENCE_I18N_KEYS,
  NOT_ON_WIFI_LINE: () => NOT_ON_WIFI_LINE,
  ONBOARDING_GROUPS: () => ONBOARDING_GROUPS,
  PRODUCT_GET_URL: () => PRODUCT_GET_URL,
  PRODUCT_LINK_I18N_KEYS: () => PRODUCT_LINK_I18N_KEYS,
  PRODUCT_NAME: () => PRODUCT_NAME,
  PRO_GET_URL: () => PRO_GET_URL,
  READINESS_I18N_KEYS: () => READINESS_I18N_KEYS,
  READINESS_LABEL: () => READINESS_LABEL,
  SWITCH_I18N_KEYS: () => SWITCH_I18N_KEYS,
  activationFailureActions: () => activationFailureActions,
  browserStore: () => browserStore,
  cleanPicks: () => cleanPicks,
  extensionStores: () => extensionStores,
  featureByKey: () => featureByKey,
  featuresIn: () => featuresIn,
  guideTopicsFor: () => guideTopicsFor,
  licenceLine: () => licenceLine,
  modelKindsFor: () => modelKindsFor,
  modelReadiness: () => modelReadiness,
  modelTabFor: () => modelTabFor,
  onboardingGroups: () => onboardingGroups,
  parseFeatureSwitches: () => parseFeatureSwitches,
  partById: () => partById,
  partReadiness: () => partReadiness,
  partsFor: () => partsFor,
  permissionReadiness: () => permissionReadiness,
  productAction: () => productAction,
  tierOf: () => tierOf,
  toggleGroupPick: () => toggleGroupPick,
  togglePartAnywhere: () => togglePartAnywhere,
  togglePartPick: () => togglePartPick,
  wifiReadiness: () => wifiReadiness,
  withFeatureSwitch: () => withFeatureSwitch
});
module.exports = __toCommonJS(index_exports);

// src/features.json
var features_default = [
  {
    key: "text",
    name: "Text models",
    group: "models",
    does: "Local models with the Wi-Fi off, remote models when you want them, and a local API for your other apps",
    modelKinds: ["chat"],
    keywords: ["llm", "llms", "language model", "local ai", "local model", "local llm", "offline ai", "offline chat", "open weight", "open source model", "qwen", "gemma", "llama", "deepseek", "mistral", "phi", "gguf", "llama.cpp", "quantized", "tokens per second", "tok/s", "openai compatible", "remote model", "local api"],
    guides: ["https://getoffgridai.co/articles/do-you-need-a-powerful-computer-to-run-local-ai-in-2026/", "https://getoffgridai.co/articles/how-to-run-a-local-openai-compatible-api-on-your-desktop-in-2026-no-cloud-no-keys/", "https://getoffgridai.co/articles/how-to-switch-between-local-and-remote-llms-on-your-phone-without-two-apps-or-two-workflows/"],
    parts: [
      { id: "chat", name: "Chat", does: "Ask anything, offline", intent: "chat", tier: "free", platforms: { desktop: "yes", mobile: "yes", extension: "yes" }, modelKinds: ["chat"], guide: { desktop: "chat", mobile: "phone-chat" } },
      { id: "own-server", name: "Use your computer's models", does: "Your phone uses the bigger models on your computer or server", intent: "private", tier: "free", platforms: { desktop: "yes", mobile: "yes" }, modelKinds: [], guide: { desktop: "phone", mobile: "computer" }, wording: { desktop: { name: "Share your models with your phone", does: "Your phone uses the bigger models on this computer" } } }
    ]
  },
  {
    key: "vision",
    name: "Vision",
    group: "models",
    does: "Ask about a photo, a page, a chart or two versions of a slide",
    modelKinds: ["vision"],
    keywords: ["vision", "vision model", "vlm", "multimodal", "ocr", "image understanding", "explain a chart", "read a screenshot", "describe a photo", "mmproj"],
    guides: ["https://getoffgridai.co/articles/how-to-explain-a-chart-with-local-ai-in-2026-without-uploading-the-image/"],
    parts: [
      { id: "ask-photo", name: "Ask about a photo", does: "Read a screenshot, a chart or a page", intent: "chat", tier: "free", platforms: { desktop: "yes", mobile: "yes", extension: "yes" }, modelKinds: ["vision"], guide: { desktop: "chat", mobile: "phone-vision" } }
    ]
  },
  {
    key: "image",
    name: "Image generation",
    group: "models",
    does: "Open image models on your own machine, with no credits and no queue",
    modelKinds: ["image"],
    keywords: ["image generation", "generate images", "text to image", "image model", "stable diffusion", "sdxl", "flux", "ai art", "image editing"],
    guides: [],
    parts: [
      { id: "images", name: "Images", does: "Pictures from a sentence", intent: "create", tier: "free", platforms: { desktop: "yes", mobile: "yes", extension: "yes" }, modelKinds: ["image"], guide: { desktop: "images", mobile: "phone-images" } }
    ]
  },
  {
    key: "video",
    name: "Video generation",
    group: "models",
    does: "Video models on your own hardware",
    modelKinds: ["video"],
    keywords: ["video generation", "generate video", "text to video", "image to video", "video model", "wan 2", "ltx video"],
    guides: [],
    parts: [
      { id: "video-studio", name: "Video", does: "One sentence to a narrated film", intent: "create", tier: "pro", platforms: { desktop: "yes", mobile: "large" }, modelKinds: ["video", "voice"], guide: { desktop: "video", mobile: "phone-video" } },
      { id: "animate-photo", name: "Animate a photo", does: "Bring a still photo to life", intent: "create", tier: "pro", platforms: { mobile: "large" }, modelKinds: ["video"], guide: { mobile: "phone-video" } }
    ]
  },
  {
    key: "stt",
    name: "Speech to text",
    group: "models",
    does: "Whisper on your computer, in the language spoken",
    modelKinds: ["speech"],
    keywords: ["transcription", "transcribe", "speech to text", "whisper", "stt", "asr", "parakeet", "subtitles"],
    guides: ["https://getoffgridai.co/articles/how-to-get-automatic-zoom-meeting-notes-on-your-mac-in-2026-no-cloud-transcription/"]
  },
  {
    key: "tts",
    name: "Text to speech",
    group: "models",
    does: "Voice replies from a local voice model",
    modelKinds: ["voice"],
    keywords: ["text to speech", "tts", "voice model", "voice reply", "voice cloning", "read aloud", "synthetic voice", "kokoro", "piper"],
    guides: [],
    parts: [
      { id: "voice-mode", name: "Voice mode", does: "Speak, and it answers aloud", intent: "chat", tier: { desktop: "free", mobile: "pro" }, platforms: { desktop: "yes", mobile: "yes" }, modelKinds: ["speech", "voice"], guide: { desktop: "chat", mobile: "phone-voice" } }
    ]
  },
  {
    key: "dictation",
    name: "Dictation",
    group: "work",
    does: "Dictate into any app, and nothing leaves your computer",
    modelKinds: ["speech"],
    keywords: ["dictation", "dictate", "voice typing", "speak to type", "push to talk"],
    guides: ["https://getoffgridai.co/articles/how-to-dictate-into-any-mac-app-with-local-ai-in-2026-no-cloud-transcription/"],
    parts: [
      { id: "dictation", name: "Dictation", does: "Speak instead of typing", intent: "write", tier: { desktop: "pro", mobile: "free" }, platforms: { desktop: "yes", mobile: "yes", extension: "yes" }, modelKinds: ["speech"], guide: { desktop: "voice", mobile: "phone-speech" } }
    ]
  },
  {
    key: "writing",
    name: "Writing",
    group: "work",
    does: "Scribe: grammar, tone and rewrites in your own style, on your device",
    modelKinds: [],
    keywords: ["scribe", "grammar", "grammar check", "spell check", "proofread", "rewrite", "writing assistant", "writing style", "tone", "ai writing", "ai slop", "em dash"],
    guides: [],
    parts: [
      { id: "scribe", name: "Scribe", does: "Grammar, tone and rewrites in any app", intent: "write", tier: "pro", platforms: { desktop: "yes", mobile: "yes", extension: "yes" }, modelKinds: ["chat"], guide: { desktop: "scribe", mobile: "phone-improve" } }
    ]
  },
  {
    key: "notes",
    name: "Notes",
    group: "work",
    does: "Notes in Markdown folders you own, synced between your devices",
    modelKinds: [],
    keywords: ["notes", "note taking", "notes app", "markdown", "second brain", "pkm", "knowledge base", "obsidian style"],
    guides: [],
    parts: [
      { id: "notes", name: "Notes", does: "Markdown notes you own", intent: "write", tier: "pro", platforms: { desktop: "yes", mobile: "yes" }, modelKinds: ["chat"], guide: { desktop: "notes", mobile: "phone-notes" } }
    ]
  },
  {
    key: "documents",
    name: "Documents",
    group: "work",
    does: "Answers from your PDFs and files, with the page each one came from",
    modelKinds: [],
    keywords: ["rag", "chat with pdf", "chat with documents", "chat with your files", "your documents", "projects", "embedding", "citations"],
    guides: ["https://getoffgridai.co/articles/how-to-chat-with-your-documents-locally-offline-rag-no-cloud/", "https://getoffgridai.co/articles/how-to-ask-ai-about-your-company-documents-in-2026-without-uploading-them/"],
    parts: [
      { id: "ask-documents", name: "Ask your documents", does: "Answers from your PDFs and files", intent: "chat", tier: "free", platforms: { desktop: "yes", mobile: "yes" }, modelKinds: ["chat"], guide: { desktop: "projects", mobile: "phone-documents" } }
    ]
  },
  {
    key: "vault",
    name: "Vault",
    group: "work",
    does: "Passwords, keys, notes and files, encrypted and unlocked only by you",
    modelKinds: [],
    keywords: ["vault", "password", "passwords", "password manager", "passkey", "api key", "credentials", "2fa", "authenticator", "breach"],
    guides: ["https://getoffgridai.co/articles/how-to-store-api-keys-securely-on-your-computer-in-2026-no-cloud-vault/"],
    parts: [
      { id: "vault", name: "Vault", does: "A vault that fills logins for you", intent: "private", tier: "pro", platforms: { desktop: "yes", mobile: "yes", extension: "yes" }, modelKinds: [], guide: { desktop: "vault", mobile: "phone-vault" } }
    ]
  },
  {
    key: "memory",
    name: "Day memory",
    group: "work",
    does: "Screen memory, an auto-journal, time tracking and clipboard history, kept on your computer",
    modelKinds: [],
    keywords: ["screen memory", "screen history", "screen recording", "recall", "remember everything", "time tracking", "work journal", "auto journal", "clipboard", "context switching", "something you saw"],
    guides: ["https://getoffgridai.co/articles/how-to-find-something-you-saw-on-your-mac-in-2026-without-taking-notes/", "https://getoffgridai.co/articles/how-to-create-a-private-work-journal-from-your-mac-activity-in-2026-no-manual-logging/", "https://getoffgridai.co/articles/how-to-recover-text-you-copied-earlier-on-your-mac-in-2026-automatic-clipboard-history/"],
    parts: [
      { id: "replay", name: "Replay and search", does: "Find anything you saw on screen", intent: "remember", tier: "pro", platforms: { desktop: "yes" }, modelKinds: ["vision"], guide: { desktop: "replay" } },
      { id: "day", name: "Your day", does: "A journal and where your time went", intent: "remember", tier: "pro", platforms: { desktop: "yes" }, modelKinds: ["chat"], guide: { desktop: "day" } },
      { id: "clipboard", name: "Clipboard", does: "Everything you copied, on every device", intent: "remember", tier: "pro", platforms: { desktop: "yes" }, modelKinds: [], guide: { desktop: "clipboard" } },
      { id: "shared-clipboard", name: "Clipboard", does: "Copy on one device, paste on another", intent: "private", tier: "pro", platforms: { mobile: "yes" }, modelKinds: [], guide: { mobile: "phone-clipboard" } }
    ]
  },
  {
    key: "meetings",
    name: "Meetings",
    group: "work",
    does: "Zoom, Meet and Teams, recorded and transcribed on your computer, with no bot in the call",
    modelKinds: [],
    keywords: ["meeting", "meetings", "meeting notes", "zoom", "google meet", "teams", "notetaker", "call recording", "without a bot"],
    guides: ["https://getoffgridai.co/articles/how-to-get-automatic-zoom-meeting-notes-on-your-mac-in-2026-no-cloud-transcription/"],
    parts: [
      { id: "meetings", name: "Meetings", does: "Recorded, transcribed and summed up, with no bot", intent: "meetings", tier: "pro", platforms: { desktop: "yes" }, modelKinds: ["speech", "chat"], guide: { desktop: "meetings" } }
    ]
  },
  {
    key: "todos",
    name: "To-dos and people",
    group: "work",
    does: "To-dos, people and companies from your day, and a morning briefing",
    modelKinds: [],
    keywords: ["to-do", "to-dos", "todo", "todos", "task list", "reminders", "calendar", "morning briefing", "briefing", "inbox", "follow up", "people and companies", "contacts", "entities"],
    guides: ["https://getoffgridai.co/articles/how-to-get-an-automatic-morning-briefing-of-meetings-and-to-dos-in-off-grid-ai-on-mac-in-2026/"],
    parts: [
      { id: "people", name: "People and projects", does: "Who and what your day was about", intent: "meetings", tier: "pro", platforms: { desktop: "yes" }, modelKinds: ["chat"], guide: { desktop: "entities" } },
      { id: "todos", name: "To-dos and approvals", does: "What needs you, in one place", intent: "work", tier: "pro", platforms: { desktop: "yes" }, modelKinds: ["chat"], guide: { desktop: "actions" } }
    ]
  },
  {
    key: "agents",
    name: "Agents",
    group: "work",
    does: "Computer Use and Web Use that work in your apps and wait for your approval",
    modelKinds: [],
    keywords: ["computer use", "web use", "browser agent", "browser automation", "agent", "agents", "agentic", "mcp", "connectors", "automate", "approval"],
    guides: ["https://getoffgridai.co/articles/how-to-automate-tasks-in-your-signed-in-browser-with-local-ai-in-2026/", "https://getoffgridai.co/articles/how-to-expose-on-device-ai-models-as-mcp-tools-local-mcp-server-no-cloud/"],
    parts: [
      { id: "assistant", name: "Assistant", does: "It knows your day and asks before it acts", intent: "work", tier: "pro", platforms: { desktop: "yes" }, modelKinds: ["chat", "speech"], guide: { desktop: "explore" } },
      { id: "computer-use", name: "Web Use and Computer Use", does: "It does the clicking, with your approval", intent: "work", tier: "free", platforms: { desktop: "yes", mobile: "via-computer", extension: "yes" }, modelKinds: ["chat", "vision"], guide: { desktop: "tasks", mobile: "phone-tools" } },
      { id: "web-search", name: "Web search and tools", does: "Fresh answers from the web", intent: "chat", tier: "free", platforms: { desktop: "yes", mobile: "yes", extension: "yes" }, modelKinds: ["chat"], guide: { desktop: "chat", mobile: "phone-tools" } },
      { id: "integrations", name: "Connectors", does: "Gmail, Calendar, Notion and more", intent: "work", tier: { desktop: "free", mobile: "pro" }, platforms: { desktop: "yes", mobile: "yes" }, modelKinds: ["chat"], guide: { desktop: "connectors", mobile: "phone-tools" } }
    ]
  },
  {
    key: "sync",
    name: "Sync",
    group: "work",
    does: "Chats, files and models move between your devices over your own Wi-Fi, encrypted",
    modelKinds: [],
    keywords: ["sync", "pair your phone", "pairing", "across devices", "transfer models", "local network", "end to end encryption", "mesh sync"],
    guides: ["https://getoffgridai.co/articles/how-to-pair-your-phone-and-computer-in-off-grid-ai-in-2026-local-chat-and-file-sync/", "https://getoffgridai.co/articles/how-to-transfer-ai-models-from-your-computer-to-your-phone-in-2026-without-downloading-them-again/"],
    parts: [
      { id: "sync", name: "Sync", does: "Chats, files and models on every device", intent: "private", tier: "pro", platforms: { desktop: "yes", mobile: "yes", extension: "yes" }, modelKinds: [], guide: { desktop: "devices", mobile: "phone-sync" } }
    ]
  }
];

// src/licence-state.ts
var LICENCE_ACTION_LABEL = {
  renew: "Renew",
  "pair-again": "Pair again",
  "enter-key": "Enter key",
  "get-pro": "Get Pro",
  "open-desktop": "Open Desktop",
  retry: "Try again",
  support: "Contact support"
};
var defaultDate = (ms) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
function endedAt(expiry, now) {
  if (expiry === null || expiry === void 0) return null;
  const ms = typeof expiry === "number" ? expiry : Date.parse(expiry);
  return Number.isFinite(ms) && ms <= now ? ms : null;
}
function licenceLine(facts) {
  if (facts.hasAccess) return null;
  if (facts.subject === "browser") {
    if (typeof facts.removedBy === "string") {
      return {
        kind: "removed",
        text: "This browser was removed in EnHydro Desktop.",
        actions: ["pair-again"]
      };
    }
    return facts.needsPro ? {
      kind: "needs-pro",
      text: "The browser extension needs EnHydro on your desktop.",
      actions: ["get-pro", "open-desktop"]
    } : null;
  }
  if (typeof facts.removedBy === "string") {
    const who = facts.removedBy.trim();
    return {
      kind: "removed",
      text: who ? `${who} removed this device from your license.` : "Another device removed this one from your license.",
      actions: ["pair-again", "enter-key"]
    };
  }
  const ended = endedAt(facts.expiry, facts.now ?? Date.now());
  if (ended !== null) {
    return {
      kind: "expired",
      text: `Your Pro license ended on ${(facts.formatDate ?? defaultDate)(ended)}.`,
      actions: ["renew", "enter-key"]
    };
  }
  if (facts.expired) {
    return { kind: "expired", text: "Your Pro license has ended.", actions: ["renew", "enter-key"] };
  }
  if (facts.hadLicence) {
    return {
      kind: "seat-lost",
      text: "This device is no longer on your Pro license.",
      actions: ["enter-key", "pair-again"]
    };
  }
  return null;
}
function activationFailureActions(code, retryable) {
  switch (code) {
    case "expired":
      return ["renew"];
    case "invalid_credential":
      return ["support"];
    default:
      return retryable ? ["retry", "support"] : ["support"];
  }
}
var LICENCE_I18N_KEYS = [
  ...Object.values(LICENCE_ACTION_LABEL),
  "This browser was removed in EnHydro Desktop.",
  "The browser extension needs EnHydro on your desktop.",
  "Another device removed this one from your license.",
  "Your Pro license has ended.",
  "This device is no longer on your Pro license."
];

// src/product-links.ts
var PRODUCT_NAME = {
  desktop: "EnHydro Desktop",
  mobile: "EnHydro Mobile",
  extension: "the browser extension"
};
var EXTENSION_STORE_URL = {
  chrome: "https://chromewebstore.google.com/detail/off-grid-ai/mohdjadebdkpineabaglhbeepcehahkd",
  firefox: "https://addons.mozilla.org/addon/off-grid-ai/"
};
var EXTENSION_STORE_NAME = {
  chrome: "Chrome Web Store",
  firefox: "Firefox Add-ons"
};
var PRODUCT_GET_URL = {
  desktop: "https://getoffgridai.co/desktop",
  mobile: "https://getoffgridai.co/mobile"
};
var PRO_GET_URL = "https://getoffgridai.co/pro/#buy";
var DESKTOP_OPEN_URL = "offgrid://open";
function browserStore(browser) {
  return /firefox|fxios|librewolf|waterfox|zen browser|floorp/i.test(browser ?? "") ? "firefox" : "chrome";
}
function productAction(input) {
  const { product } = input;
  if (input.have) {
    return {
      product,
      kind: "open",
      label: product === "extension" ? "Open the extension" : `Open ${PRODUCT_NAME[product]}`,
      ...product === "desktop" ? { url: DESKTOP_OPEN_URL } : {}
    };
  }
  if (product === "extension") {
    const store = browserStore(input.browser);
    return { product, kind: "get", label: "Get the extension", url: EXTENSION_STORE_URL[store], store };
  }
  return { product, kind: "get", label: `Get ${PRODUCT_NAME[product]}`, url: PRODUCT_GET_URL[product] };
}
function extensionStores() {
  return ["chrome", "firefox"].map((store) => ({
    store,
    name: EXTENSION_STORE_NAME[store],
    url: EXTENSION_STORE_URL[store]
  }));
}
var PRODUCT_LINK_I18N_KEYS = [
  "Get the extension",
  "Open the extension",
  ...["desktop", "mobile"].flatMap((p) => [`Get ${PRODUCT_NAME[p]}`, `Open ${PRODUCT_NAME[p]}`]),
  ...Object.values(EXTENSION_STORE_NAME)
];

// src/readiness.ts
var NEED_LINE = {
  chat: "Needs a chat model.",
  vision: "Needs a model that can see pictures.",
  image: "Needs an image model.",
  video: "Needs a video model.",
  speech: "Needs a speech model.",
  voice: "Needs a voice.",
  tools: "Needs a model that can use tools."
};
var PERMISSION_LINE = {
  microphone: "Microphone access is off.",
  camera: "Camera access is off.",
  photos: "Photo access is off.",
  notifications: "Notifications are off.",
  calendar: "Calendar access is off.",
  "local-network": "Local Network access is off.",
  accessibility: "Accessibility access is off.",
  "screen-recording": "Screen recording is off."
};
var OFFLINE_LINE = "{0} is offline. Wake it, or get a model here.";
var NOT_ON_WIFI_LINE = "This phone is not on Wi-Fi.";
var READINESS_LABEL = {
  getModel: "Get a model",
  chooseModel: "Choose model",
  retry: "Try again",
  allow: "Allow",
  openSettings: "Open Settings"
};
var READY = { ready: true, line: "", lineArgs: [] };
var modelTabFor = (need) => need === "tools" || need === "vision" ? "chat" : need;
function modelReadiness(input) {
  if (input.ready) return READY;
  const getModel = { kind: "get-model", label: READINESS_LABEL.getModel, tab: modelTabFor(input.need) };
  if (input.offlineComputer) {
    return {
      ready: false,
      line: OFFLINE_LINE,
      lineArgs: [input.offlineComputer],
      action: { kind: "retry", label: READINESS_LABEL.retry },
      also: input.canChoose ? { kind: "choose-model", label: READINESS_LABEL.chooseModel } : getModel
    };
  }
  return {
    ready: false,
    line: NEED_LINE[input.need],
    lineArgs: [],
    action: input.canChoose ? { kind: "choose-model", label: READINESS_LABEL.chooseModel } : getModel
  };
}
function partReadiness(needs, models) {
  for (const need of needs) {
    const have = models[need];
    if (!have?.ready) return modelReadiness({ need, ready: false, canChoose: have?.canChoose });
  }
  return READY;
}
function permissionReadiness(permission, status) {
  if (status === "granted") return READY;
  return {
    ready: false,
    line: PERMISSION_LINE[permission],
    lineArgs: [],
    action: status === "ask" ? { kind: "allow", label: READINESS_LABEL.allow, permission } : { kind: "open-settings", label: READINESS_LABEL.openSettings, permission }
  };
}
function wifiReadiness(onWifi) {
  if (onWifi) return READY;
  return { ready: false, line: NOT_ON_WIFI_LINE, lineArgs: [], action: { kind: "retry", label: READINESS_LABEL.retry } };
}
var READINESS_I18N_KEYS = [
  ...Object.values(NEED_LINE),
  ...Object.values(PERMISSION_LINE),
  OFFLINE_LINE,
  NOT_ON_WIFI_LINE,
  ...Object.values(READINESS_LABEL)
];

// src/names.ts
var FEATURE_NAMES = {
  chat: "Chat",
  images: "Images",
  video: "Video",
  /** Talking with it and hearing the answer. */
  voiceMode: "Voice mode",
  /** Speaking instead of typing. */
  dictation: "Dictation",
  /** Spelling, grammar, rewrites and tone ("Improve" is its action, not its name). */
  scribe: "Scribe",
  notes: "Notes",
  /** Your documents, and the chats that use them. */
  projects: "Projects",
  vault: "Vault",
  clipboard: "Clipboard",
  /** Pairing your devices and what moves between them. */
  sync: "Sync",
  /** Accounts (Google, Microsoft, email, calendar) and MCP servers the assistant can use. */
  connectors: "Connectors",
  /** The assistant that knows your day and asks before it acts. Ares is its wake word, not its name. */
  assistant: "Assistant",
  models: "Models",
  tasks: "Tasks",
  day: "Day",
  reflect: "Reflect",
  replay: "Replay",
  meetings: "Meetings",
  actions: "Actions",
  entities: "Entities",
  search: "Search",
  notifications: "Notifications"
};

// src/switches.ts
var FEATURE_SWITCHES = [
  { id: "vault", name: FEATURE_NAMES.vault, does: "Saves, fills and offers your passwords" },
  { id: "scribe", name: FEATURE_NAMES.scribe, does: "Spelling, grammar and rewrites in text boxes" }
];
var DEFAULT_FEATURE_SWITCHES = { vault: true, scribe: true };
var parseFeatureSwitches = (raw) => {
  const r = typeof raw === "object" && raw !== null ? raw : {};
  return { vault: r.vault !== false, scribe: r.scribe !== false };
};
var withFeatureSwitch = (switches, id, on) => ({ ...switches, [id]: on });
var SWITCH_I18N_KEYS = FEATURE_SWITCHES.flatMap((s) => [s.name, s.does]);

// src/index.ts
var FEATURES = features_default;
var ONBOARDING_GROUPS = [
  { id: "chat", name: "Chat and ask", does: "Questions, your documents, your photos" },
  { id: "create", name: "Create", does: "Pictures and short films from a sentence" },
  { id: "write", name: "Write", does: "Fix, rewrite and dictate" },
  { id: "remember", name: "Remember", does: "Find anything you saw or did" },
  { id: "meetings", name: "Meetings and people", does: "Notes from every call, with no bot" },
  { id: "work", name: "Get work done", does: "It does the clicking, with your approval" },
  { id: "private", name: "Private and connected", does: "Passwords, sync and your own models" }
];
var I18N_KEYS = [
  ...new Set(
    ONBOARDING_GROUPS.flatMap((g) => [g.name, g.does]).concat(
      FEATURES.flatMap(
        (f) => (f.parts ?? []).flatMap((p) => [
          p.name,
          p.does,
          ...Object.values(p.wording ?? {}).flatMap((w) => w ? [w.name, w.does] : [])
        ])
      ),
      READINESS_I18N_KEYS,
      LICENCE_I18N_KEYS,
      PRODUCT_LINK_I18N_KEYS,
      SWITCH_I18N_KEYS
    )
  )
];
var DEFAULT_PICKS = { groups: ["chat"], parts: ["chat"] };
var FEATURE_PARTS = FEATURES.flatMap(
  (f) => (f.parts ?? []).map((p) => ({ ...p, feature: f.key }))
);
var partById = (id) => FEATURE_PARTS.find((p) => p.id === id);
var tierOf = (part, platform) => typeof part.tier === "string" ? part.tier : part.tier[platform] ?? "pro";
var onboardingGroups = (platform) => ONBOARDING_GROUPS.filter((g) => FEATURE_PARTS.some((p) => p.intent === g.id && p.platforms[platform]));
var partsFor = (groups, platform) => ONBOARDING_GROUPS.filter((g) => groups.includes(g.id)).flatMap(
  (g) => FEATURE_PARTS.filter((p) => p.intent === g.id && p.platforms[platform]).map((p) => ({
    ...p,
    ...p.wording?.[platform]
  }))
);
var cleanPicks = (picks, platform) => {
  const offered = new Set(onboardingGroups(platform).map((g) => g.id));
  const groups = picks.groups.filter((g) => offered.has(g));
  const parts = new Set(partsFor(groups, platform).map((p) => p.id));
  return { groups, parts: picks.parts.filter((p) => parts.has(p)) };
};
var toggleGroupPick = (picks, id, platform) => {
  if (picks.groups.includes(id)) {
    return cleanPicks({ groups: picks.groups.filter((g) => g !== id), parts: picks.parts }, platform);
  }
  const first = partsFor([id], platform)[0];
  return cleanPicks(
    {
      groups: [...picks.groups, id],
      parts: first && !picks.parts.includes(first.id) ? [...picks.parts, first.id] : picks.parts
    },
    platform
  );
};
var togglePartPick = (picks, id) => ({
  groups: picks.groups,
  parts: picks.parts.includes(id) ? picks.parts.filter((p) => p !== id) : [...picks.parts, id]
});
var togglePartAnywhere = (picks, id, platform) => {
  const parts = picks.parts.includes(id) ? picks.parts.filter((p) => p !== id) : [...picks.parts, id];
  const groups = onboardingGroups(platform).map((g) => g.id).filter((g) => partsFor([g], platform).some((p) => parts.includes(p.id)));
  return cleanPicks({ groups, parts }, platform);
};
var modelKindsFor = (parts, platform, pro) => {
  const kinds = /* @__PURE__ */ new Set(["chat"]);
  for (const id of parts) {
    const p = partById(id);
    if (!p || !p.platforms[platform] || p.platforms[platform] === "via-computer") continue;
    if (tierOf(p, platform) === "pro" && !pro) continue;
    for (const k of p.modelKinds) kinds.add(k);
  }
  return [...kinds];
};
var guideTopicsFor = (parts, platform) => [
  ...new Set(parts.map((id) => partById(id)?.guide[platform]).filter((t) => Boolean(t)))
];
var featureByKey = (key) => FEATURES.find((f) => f.key === key);
var escape = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
var MATCHERS = FEATURES.map((f) => ({ key: f.key, re: new RegExp("(^|[^a-z0-9])(" + f.keywords.map(escape).join("|") + ")($|[^a-z0-9])") }));
var featuresIn = (text) => {
  const t = String(text || "").toLowerCase().replace(/[-_/]+/g, " ");
  return MATCHERS.filter((m) => m.re.test(t)).map((m) => m.key);
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  DEFAULT_FEATURE_SWITCHES,
  DEFAULT_PICKS,
  DESKTOP_OPEN_URL,
  EXTENSION_STORE_NAME,
  EXTENSION_STORE_URL,
  FEATURES,
  FEATURE_NAMES,
  FEATURE_PARTS,
  FEATURE_SWITCHES,
  I18N_KEYS,
  LICENCE_ACTION_LABEL,
  LICENCE_I18N_KEYS,
  NOT_ON_WIFI_LINE,
  ONBOARDING_GROUPS,
  PRODUCT_GET_URL,
  PRODUCT_LINK_I18N_KEYS,
  PRODUCT_NAME,
  PRO_GET_URL,
  READINESS_I18N_KEYS,
  READINESS_LABEL,
  SWITCH_I18N_KEYS,
  activationFailureActions,
  browserStore,
  cleanPicks,
  extensionStores,
  featureByKey,
  featuresIn,
  guideTopicsFor,
  licenceLine,
  modelKindsFor,
  modelReadiness,
  modelTabFor,
  onboardingGroups,
  parseFeatureSwitches,
  partById,
  partReadiness,
  partsFor,
  permissionReadiness,
  productAction,
  tierOf,
  toggleGroupPick,
  togglePartAnywhere,
  togglePartPick,
  wifiReadiness,
  withFeatureSwitch
});
