// After the next render: a pin or a site let go may join a group, whose marker takes the place of its own.
const focusOnceDrawn = (selector: string) =>
  requestAnimationFrame(() => document.querySelector<HTMLElement>(selector)?.focus());

/** Puts the keyboard on the map's marker of a pin, or on the group that holds it, if the map shows it. */
export function focusMarker(pinId: string): void {
  const id = CSS.escape(pinId);
  focusOnceDrawn(`.pin-marker[data-pin-id="${id}"], .pin-group[data-pin-ids~="${id}"]`);
}

/** Puts the keyboard on a site's label, or on the group that holds it, if the map shows it. */
export function focusSiteMarker(siteId: string): void {
  const id = CSS.escape(siteId);
  focusOnceDrawn(`.site-marker[data-site-id="${id}"], .site-group[data-site-ids~="${id}"]`);
}
