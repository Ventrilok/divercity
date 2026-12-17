import { useEffect, useRef } from "react";
import { text } from "../i18n/text";
import { SCREEN_PATHS } from "../lib/routes";
import { Link } from "../links/Link";
import "./screens.css";
import { useScreenTitle } from "./useScreenTitle";

/** The page for an address where no screen lives. */
export function PlainScreen() {
  const page = text.screens.notFound;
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
        {text.screens.backToMap}
      </Link>
    </main>
  );
}
