/** An address found in a diver's text, and the site it really opens. */
export type WebLink = { href: string; host: string };

const ADDRESS = /(?:https?:\/\/|(?<![\p{L}\p{N}@])www\.)[^\s<>"“”«»]+/giu;

/** Without the punctuation of the sentence around it; a parenthesis opened in the address stays closed. */
function withoutTail(address: string): string {
  let kept = address;
  while (
    /[.,;:!?'’…\]]$/.test(kept) ||
    (kept.endsWith(")") && kept.split(")").length > kept.split("(").length)
  ) {
    kept = kept.slice(0, -1);
  }
  return kept;
}

function linkTo(address: string): WebLink | null {
  try {
    const url = new URL(/^www\./i.test(address) ? `https://${address}` : address);
    // « https://google.com@evil.example/ » opens evil.example: what comes before the @ only misleads.
    url.username = "";
    url.password = "";
    return url.host.includes(".") ? { href: url.href, host: url.host } : null;
  } catch {
    return null;
  }
}

/** The web addresses of a text, http and https only, each once: what the browser would open, not what is written. */
export function webLinks(text: string): WebLink[] {
  const links = new Map<string, WebLink>();
  for (const [found] of text.matchAll(ADDRESS)) {
    const link = linkTo(withoutTail(found));
    if (link) links.set(link.href, link);
  }
  return [...links.values()];
}
