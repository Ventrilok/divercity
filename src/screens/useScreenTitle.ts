import { useEffect } from "react";
import { fr } from "../i18n/fr";

/** Names the browser tab after the screen. */
export function useScreenTitle(screen: string): void {
  useEffect(() => {
    document.title = fr.pageTitle(screen);
  }, [screen]);
}
