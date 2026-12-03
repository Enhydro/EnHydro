// The promo for private cloud models (Boost): too-big models on our private servers. One copy for
// every app. The website owns the price and which offer is open; the apps show this and link there.
// Bump `version` to show the promo once more to people who closed it.

export type BoostPromoDevice = "phone" | "computer";
/** Where the promo shows, for its analytics: the models list, a model settings surface, a step
 * of onboarding, or the feature row on Home. */
export type BoostPromoSurface = "models" | "model_settings" | "onboarding" | "home" | "pro_tab" | "remote_servers";

export const BOOST_PROMO = {
  version: "2026-11-17",
  url: "https://getoffgridai.co/boost",
  action: "Claim my discount",
  close: "Close",
} as const;

export interface BoostPromoCopy {
  title: string;
  /** The offer in a few words, for a slim row. */
  line: string;
  body: string;
  action: string;
  close: string;
  url: string;
}

/** Boost as a server in an app's remote servers: everything but the person's own key. Boost speaks
 * the OpenAI API, so it is added like any other server; only its key is the person's. */
export const BOOST_SERVER = {
  name: "Boost",
  endpoint: "https://api.getoffgridai.co/v1",
} as const;

/** The promo's words for a phone or a computer. A computer is never named by its OS. */
export function boostPromoCopy(device: BoostPromoDevice): BoostPromoCopy {
  const small = device === "phone" ? "a bigger phone" : "a new computer";
  const yours = device === "phone" ? "your phone" : "your computer";
  return {
    title: `Smarter answers, without ${small}.`,
    line: "Up to 50% off on our private servers.",
    body: `Run AI models too big for ${yours} on our private servers. We never keep your chats. Up to 50% off for as long as you stay.`,
    action: BOOST_PROMO.action,
    close: BOOST_PROMO.close,
    url: BOOST_PROMO.url,
  };
}

/** Every word the promo shows, for the translation catalogs (the apps render the copy as data). */
export const BOOST_PROMO_I18N_KEYS: string[] = [
  ...new Set(
    (["phone", "computer"] as const).flatMap((device) => {
      const { title, line, body, action, close } = boostPromoCopy(device);
      return [title, line, body, action, close];
    }),
  ),
];

/** The offer page, tagged with the app and the surface that sent the person (the site's UTM
 * format: utm_source names the app, utm_medium the place, utm_campaign stays in-app). */
export function boostPromoLink(app: "mobile" | "desktop", surface: BoostPromoSurface): string {
  const medium = `boost-${surface.replace("_", "-")}`;
  return `${BOOST_PROMO.url}?utm_source=off-grid-${app}-app&utm_medium=${medium}&utm_campaign=in-app`;
}

/** Shown unless this version was closed. A new version shows it once more. */
export function boostPromoVisible(closedVersion: string | null | undefined): boolean {
  return closedVersion !== BOOST_PROMO.version;
}
