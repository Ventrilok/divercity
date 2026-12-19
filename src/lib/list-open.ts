/** A list the browser closes itself on Escape is open: a popover, or a field's choices. */
export const listOpen = (): boolean =>
  // `:is` forgives browsers without `:open`.
  document.querySelector(":is(:popover-open, select:open)") !== null;
