import { useEffect, useRef } from "react";
import { text } from "../i18n/text";
import { LegalPage } from "../info/LegalPage";
import { SCREEN_PATHS } from "../lib/routes";
import { Link } from "../links/Link";
import { useScreenTitle } from "./useScreenTitle";

export function PrivacyScreen() {
  useScreenTitle(text.screens.titles.privacy);
  const heading = useRef<HTMLHeadingElement>(null);
  // A screen reader starts reading the new screen at its title.
  useEffect(() => heading.current?.focus(), []);
  return (
    <LegalPage
      heading={heading}
      title={text.screens.titles.privacy}
      {...text.privacy}
      pageLink={(page, text) => <Link href={SCREEN_PATHS[page]}>{text}</Link>}
    />
  );
}
