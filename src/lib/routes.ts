/** Each screen of the site lives at one fixed address. */
export const SCREEN_PATHS = {
  map: "/map",
  pins: "/map/pins",
  signIn: "/sign-in",
  signUp: "/sign-up",
  forgotPassword: "/forgot-password",
  profile: "/profile",
  contact: "/contact",
  about: "/about",
  privacy: "/privacy",
  terms: "/terms",
} as const;

/** The three steps of the page « Comment ça marche »: links already shared lead there. */
export const HOW_IT_WORKS_ANCHOR = "how-it-works";

export type Screen = keyof typeof SCREEN_PATHS;

function isScreen(name: string): name is Screen {
  return name in SCREEN_PATHS;
}

/** The screen at an address, or null when none lives there. A final slash is forgiven. */
export function screenAt(pathname: string): Screen | null {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return (
    Object.keys(SCREEN_PATHS)
      .filter(isScreen)
      .find((screen) => SCREEN_PATHS[screen] === path) ?? null
  );
}

type Address = { pathname: string; search: string; hash: string };

/**
 * Where the site's root leads: to the map, with the pin, the view and the sign-in fragment of links
 * sent before the screens had addresses. Null for any other address.
 */
export function homeRedirect({ pathname, search, hash }: Address): string | null {
  return pathname === "/" || pathname === "/index.html" ? SCREEN_PATHS.map + search + hash : null;
}

/** The pins page, its lists set on one site and its lake. */
export const sitePinsAddress = (siteId: string) => `${SCREEN_PATHS.pins}?site=${siteId}`;

/** The site the pins page's address names, or null. */
export const siteIdIn = (search: string) => new URLSearchParams(search).get("site");

/** The sign-in page, with the page to come back to once signed in. */
export function signInAddress(from: string): string {
  return `${SCREEN_PATHS.signIn}?return=${encodeURIComponent(from)}`;
}

// Stands for this site while an address is read: only an address that stays on it is followed.
const OWN_SITE = "https://divercity.invalid";
const ACCOUNT_PATHS: readonly string[] = [
  SCREEN_PATHS.signIn,
  SCREEN_PATHS.signUp,
  SCREEN_PATHS.forgotPassword,
];

/** The page an address names, read as the browser reads it, or null when it would leave this site. */
function ownPage(address: string): string | null {
  if (!address.startsWith("/")) return null;
  try {
    // The browser drops tabs and line breaks and reads « \ » as « / »: « /\t/site » opens another site.
    const url = new URL(address, OWN_SITE);
    return url.origin === OWN_SITE ? url.pathname + url.search + url.hash : null;
  } catch {
    return null;
  }
}

/**
 * Where a sign-in leads back to: the page it was asked from. The map when none is named, when it is not on this
 * site, or when it is an account page, which a signed-in diver would only be led away from.
 */
export function returnAddress(search: string): string {
  const back = ownPage(new URLSearchParams(search).get("return") ?? "");
  if (back === null || ACCOUNT_PATHS.includes(screenPath(back))) return SCREEN_PATHS.map;
  return back;
}

function screenPath(page: string): string {
  return new URL(page, OWN_SITE).pathname.replace(/(.)\/+$/, "$1");
}

/** The element a fragment names, as an id; null when there is none or when it cannot be read. */
export function fragmentId(hash: string): string | null {
  if (hash.length < 2) return null;
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return null;
  }
}
