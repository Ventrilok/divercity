import { useEffect } from "react";

// The browser then asks its own "Leave page?" before a reload or a closed tab erases the form.
function warn(event: BeforeUnloadEvent) {
  event.preventDefault();
}

/** While `active`, leaving the page asks the diver first. */
export function useLeaveWarning(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [active]);
}
