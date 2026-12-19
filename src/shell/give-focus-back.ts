import type { RefObject, ToggleEvent } from "react";

/**
 * On a popover's toggle: once closed, its button takes the focus, unless something else already has it. The browser
 * does it for the Escape key only: not after a press outside, nor for a popover inside another.
 */
export function giveFocusBack(
  event: ToggleEvent<HTMLElement>,
  button: RefObject<HTMLElement | null>,
) {
  const { target, currentTarget, newState } = event;
  // The toggle of a popover inside this one comes here too.
  if (target !== currentTarget || newState === "open") return;
  const focused = document.activeElement;
  if (focused === document.body || currentTarget.contains(focused)) button.current?.focus();
}
