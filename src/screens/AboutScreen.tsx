import { useEffect, useRef } from "react";
import { fr } from "../i18n/fr";
import { AboutPage } from "../info/AboutPage";
import { useScreenTitle } from "./useScreenTitle";

export function AboutScreen() {
  useScreenTitle(fr.screens.titles.about);
  const heading = useRef<HTMLHeadingElement>(null);
  // A screen reader starts reading at the title, or at the part the address names, such as « Comment ça marche ».
  useEffect(() => {
    const part = location.hash
      ? document.getElementById(decodeURIComponent(location.hash.slice(1)))
      : null;
    (part ?? heading.current)?.focus();
  }, []);
  return <AboutPage heading={heading} />;
}
