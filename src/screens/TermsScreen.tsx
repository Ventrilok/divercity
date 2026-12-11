import { useEffect, useRef } from "react";
import { fr } from "../i18n/fr";
import { LegalPage } from "../info/LegalPage";
import { SCREEN_PATHS } from "../lib/routes";
import { Link } from "../links/Link";
import { useScreenTitle } from "./useScreenTitle";

export function TermsScreen() {
  useScreenTitle(fr.screens.titles.terms);
  const heading = useRef<HTMLHeadingElement>(null);
  // A screen reader starts reading the new screen at its title.
  useEffect(() => heading.current?.focus(), []);
  return (
    <LegalPage
      heading={heading}
      title={fr.screens.titles.terms}
      {...fr.terms}
      pageLink={(page, text) => <Link href={SCREEN_PATHS[page]}>{text}</Link>}
    />
  );
}
