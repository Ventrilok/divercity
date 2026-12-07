import { useEffect, useRef } from "react";
import { fr } from "../i18n/fr";
import { SCREEN_PATHS, type Screen } from "../lib/routes";
import { Link } from "../links/Link";
import "./screens.css";
import { useScreenTitle } from "./useScreenTitle";

type PlainScreenProps = { screen: Exclude<Screen, "map"> | null };

/** A screen still to be drawn, or the page for an address where no screen lives. */
export function PlainScreen({ screen }: PlainScreenProps) {
  const page =
    screen === null
      ? fr.screens.notFound
      : { title: fr.screens.titles[screen], text: fr.screens.coming };
  useScreenTitle(page.title);
  const heading = useRef<HTMLHeadingElement>(null);
  // A screen reader starts reading the new screen at its title.
  useEffect(() => heading.current?.focus(), []);

  return (
    <main className="plain-screen">
      <h2 ref={heading} tabIndex={-1}>
        {page.title}
      </h2>
      <p>{page.text}</p>
      <Link href={SCREEN_PATHS.map} className="button-secondary">
        {fr.screens.backToMap}
      </Link>
    </main>
  );
}
