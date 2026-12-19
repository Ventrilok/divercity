import { useEffect, useRef } from "react";
import { text } from "../i18n/text";
import { AboutPage } from "../info/AboutPage";
import { fragmentId, SCREEN_PATHS, screenAt } from "../lib/routes";
import { Link } from "../links/Link";
import { useScreenTitle } from "./useScreenTitle";

export function AboutScreen() {
  useScreenTitle(text.screens.titles.about);
  const heading = useRef<HTMLHeadingElement>(null);
  // A screen reader starts reading at the title, or at the part the address names, such as « Comment ça marche ».
  // « Comment contribuer » in the menu may name that part while the page is open: the address then changes in place.
  useEffect(() => {
    const focusPart = () => {
      // Also told of the address that leaves this page.
      if (screenAt(location.pathname) !== "about") return;
      const id = fragmentId(location.hash);
      const part = id === null ? null : document.getElementById(id);
      (part ?? heading.current)?.focus();
    };
    focusPart();
    window.addEventListener("popstate", focusPart);
    return () => window.removeEventListener("popstate", focusPart);
  }, []);
  return (
    <AboutPage
      heading={heading}
      pageLink={(page, text) => <Link href={SCREEN_PATHS[page]}>{text}</Link>}
    />
  );
}
