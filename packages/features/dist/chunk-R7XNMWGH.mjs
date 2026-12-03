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

export {
  LICENCE_ACTION_LABEL,
  licenceLine,
  activationFailureActions,
  LICENCE_I18N_KEYS,
  PRODUCT_NAME,
  EXTENSION_STORE_URL,
  EXTENSION_STORE_NAME,
  PRODUCT_GET_URL,
  PRO_GET_URL,
  DESKTOP_OPEN_URL,
  browserStore,
  productAction,
  extensionStores,
  PRODUCT_LINK_I18N_KEYS,
  NOT_ON_WIFI_LINE,
  READINESS_LABEL,
  modelTabFor,
  modelReadiness,
  partReadiness,
  permissionReadiness,
  wifiReadiness,
  READINESS_I18N_KEYS
};
