import { useEffect, useRef } from "react";
import { fr } from "../i18n/fr";
import { ContactPage } from "../info/ContactPage";
import { SCREEN_PATHS } from "../lib/routes";
import { Link } from "../links/Link";
import { useScreenTitle } from "./useScreenTitle";

export function ContactScreen() {
  useScreenTitle(fr.screens.titles.contact);
  const heading = useRef<HTMLHeadingElement>(null);
  // A screen reader starts reading the new screen at its title.
  useEffect(() => heading.current?.focus(), []);
  return (
    <ContactPage
      heading={heading}
      mapLink={(text) => <Link href={SCREEN_PATHS.map}>{text}</Link>}
    />
  );
}
