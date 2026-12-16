/** Puts the keyboard on the map's marker of a pin, if the map shows it. */
export function focusMarker(pinId: string): void {
  document.querySelector<HTMLElement>(`.pin-marker[data-pin-id="${CSS.escape(pinId)}"]`)?.focus();
}

/** Puts the keyboard on a site's label, if the map shows it. */
export function focusSiteMarker(siteId: string): void {
  document
    .querySelector<HTMLElement>(`.site-marker[data-site-id="${CSS.escape(siteId)}"]`)
    ?.focus();
}
