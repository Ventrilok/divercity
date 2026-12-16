/** Puts the keyboard on the map's marker of a pin, or on the group that holds it, if the map shows it. */
export function focusMarker(pinId: string): void {
  const id = CSS.escape(pinId);
  // After the next render: a pin let go may join a group, whose marker takes the place of its own.
  requestAnimationFrame(() =>
    document
      .querySelector<HTMLElement>(
        `.pin-marker[data-pin-id="${id}"], .pin-group[data-pin-ids~="${id}"]`,
      )
      ?.focus(),
  );
}

/** Puts the keyboard on a site's label, if the map shows it. */
export function focusSiteMarker(siteId: string): void {
  document
    .querySelector<HTMLElement>(`.site-marker[data-site-id="${CSS.escape(siteId)}"]`)
    ?.focus();
}
