import { Fragment, type ReactNode } from "react";
import type { Prose } from "../i18n/fr-about";
import { SOURCE_CODE_URL } from "./source-code";

/** The link to the contact page: the screen makes it, as it knows the addresses. */
export type ContactLink = (text: string) => ReactNode;

/** A paragraph of the site's own prose, its bold words and links drawn as such, never as HTML. */
export function ProseText({ prose, contactLink }: { prose: Prose; contactLink: ContactLink }) {
  return (
    <p>
      {prose.map((piece, index) => {
        if (typeof piece === "string") return piece;
        if ("strong" in piece) return <strong key={index}>{piece.strong}</strong>;
        if (piece.to === "contact")
          return <Fragment key={index}>{contactLink(piece.link)}</Fragment>;
        return (
          <a key={index} href={SOURCE_CODE_URL}>
            {piece.link}
          </a>
        );
      })}
    </p>
  );
}
