/** Puts the keyboard on the map's marker of a pin, if the map shows it. */
export function focusMarker(pinId: string): void {
  document.querySelector<HTMLElement>(`.pin-marker[data-pin-id="${CSS.escape(pinId)}"]`)?.focus();
}
