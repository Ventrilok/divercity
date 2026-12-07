/** Each screen of the site lives at one fixed address. */
export const SCREEN_PATHS = {
  map: "/boudry-plage",
  pins: "/boudry-plage/epingles",
  signIn: "/connexion",
  signUp: "/inscription",
  forgotPassword: "/mot-de-passe-oublie",
  profile: "/profil",
  contact: "/contact",
  about: "/a-propos",
} as const;

/** The part of À propos that tells how to contribute, as the menu links to it. */
export const HOW_IT_WORKS_ANCHOR = "comment-ca-marche";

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
  return pathname === "/" ? SCREEN_PATHS.map + search + hash : null;
}

/** The sign-in page, with the page to come back to once signed in. */
export function signInAddress(from: string): string {
  return `${SCREEN_PATHS.signIn}?retour=${encodeURIComponent(from)}`;
}

// A path of this site only: « //site », « /\site » or « https://site » would lead the diver to another site.
const OWN_PATH = /^\/(?![/\\])/;

/** Where a sign-in leads back to: the page it was asked from, the map when none or when it is not on this site. */
export function returnAddress(search: string): string {
  const back = new URLSearchParams(search).get("retour");
  return back !== null && OWN_PATH.test(back) ? back : SCREEN_PATHS.map;
}
