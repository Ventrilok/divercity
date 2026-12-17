import { useEffect } from "react";
import { text } from "../i18n/text";

/** Names the browser tab after the screen. */
export function useScreenTitle(screen: string): void {
  useEffect(() => {
    document.title = text.pageTitle(screen);
  }, [screen]);
}
