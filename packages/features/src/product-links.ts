// One "Get / Open <app>" action for every place a feature needs another Off Grid AI app: the
// extension's first run, the desktop's Vault, Web Use and Pro page, the phone's Pro tab, the guide.
// The app showing it says what it knows (is that app already paired, which browser the person
// uses); this decides the label and where it goes. Each app only draws the button.

/** The other app a screen points at. */
export type OtherProduct = 'desktop' | 'mobile' | 'extension';
/** The two extension stores. Every Chromium browser installs from the Chrome Web Store. */
export type BrowserStore = 'chrome' | 'firefox';

export const PRODUCT_NAME: Record<OtherProduct, string> = {
  desktop: 'Off Grid AI Desktop',
  mobile: 'Off Grid AI Mobile',
  extension: 'the browser extension',
};

export const EXTENSION_STORE_URL: Record<BrowserStore, string> = {
  chrome: 'https://chromewebstore.google.com/detail/off-grid-ai/mohdjadebdkpineabaglhbeepcehahkd',
  firefox: 'https://addons.mozilla.org/addon/off-grid-ai/',
};

export const EXTENSION_STORE_NAME: Record<BrowserStore, string> = {
  chrome: 'Chrome Web Store',
  firefox: 'Firefox Add-ons',
};

/** Where each app is downloaded. The extension has one page per store (EXTENSION_STORE_URL). */
export const PRODUCT_GET_URL: Record<Exclude<OtherProduct, 'extension'>, string> = {
  desktop: 'https://getoffgridai.co/desktop',
  mobile: 'https://getoffgridai.co/mobile',
};

/** Where Pro is bought, for an app that has no checkout of its own (the extension). */
export const PRO_GET_URL = 'https://getoffgridai.co/pro/#buy';

/** Opens or focuses the desktop app from a browser on the same computer. */
export const DESKTOP_OPEN_URL = 'offgrid://open';

/** The store a browser installs from, by its name or user agent. Unknown reads as Chrome. */
export function browserStore(browser: string | null | undefined): BrowserStore {
  return /firefox|fxios|librewolf|waterfox|zen browser|floorp/i.test(browser ?? '') ? 'firefox' : 'chrome';
}

export interface ProductActionInput {
  product: OtherProduct;
  /** That app is already there: paired with this one, or known to be installed. */
  have?: boolean;
  /** The person's browser (name or user agent), for the extension's store. */
  browser?: string | null;
}

export interface ProductAction {
  product: OtherProduct;
  /** `open`: the app is there, go to it. `get`: it is not, go to where it is installed. */
  kind: 'open' | 'get';
  label: string;
  /**
   * Where the button goes. For `get`, the download page or store. For `open`, the desktop's own
   * link when the desktop is the target; any other `open` is a screen of the app showing it
   * (Devices, Sync), so there is no URL.
   */
  url?: string;
  /** For the extension: the store `url` points at. */
  store?: BrowserStore;
}

/** The action to show where a feature needs `product`. */
export function productAction(input: ProductActionInput): ProductAction {
  const { product } = input;
  if (input.have) {
    return {
      product,
      kind: 'open',
      label: product === 'extension' ? 'Open the extension' : `Open ${PRODUCT_NAME[product]}`,
      ...(product === 'desktop' ? { url: DESKTOP_OPEN_URL } : {}),
    };
  }
  if (product === 'extension') {
    const store = browserStore(input.browser);
    return { product, kind: 'get', label: 'Get the extension', url: EXTENSION_STORE_URL[store], store };
  }
  return { product, kind: 'get', label: `Get ${PRODUCT_NAME[product]}`, url: PRODUCT_GET_URL[product] };
}

/** Both stores, for a device that cannot know the computer's browser (the phone). */
export function extensionStores(): Array<{ store: BrowserStore; name: string; url: string }> {
  return (['chrome', 'firefox'] as const).map((store) => ({
    store,
    name: EXTENSION_STORE_NAME[store],
    url: EXTENSION_STORE_URL[store],
  }));
}

/** The text these actions show, for the apps' translation collect pass. */
export const PRODUCT_LINK_I18N_KEYS: string[] = [
  'Get the extension',
  'Open the extension',
  ...(['desktop', 'mobile'] as const).flatMap((p) => [`Get ${PRODUCT_NAME[p]}`, `Open ${PRODUCT_NAME[p]}`]),
  ...Object.values(EXTENSION_STORE_NAME),
];
