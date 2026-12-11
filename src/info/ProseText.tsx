import { Fragment, type ReactNode } from "react";
import type { Prose, ProsePage } from "../i18n/fr-about";
import { CONTACT_ADDRESS } from "./contact-address";
import { SOURCE_CODE_URL } from "./source-code";

/** A link to a page of the site: the screen makes it, as it knows the addresses. */
export type PageLink = (page: ProsePage, text: string) => ReactNode;

/** A paragraph of the site's own prose, its bold words and links drawn as such, never as HTML. */
export function ProseText({ prose, pageLink }: { prose: Prose; pageLink: PageLink }) {
  return (
    <p>
      {prose.map((piece, index) => {
        if (typeof piece === "string") return piece;
        if ("strong" in piece) return <strong key={index}>{piece.strong}</strong>;
        if ("contactAddress" in piece)
          return (
            <a key={index} href={`mailto:${CONTACT_ADDRESS}`}>
              {CONTACT_ADDRESS}
            </a>
          );
        if ("url" in piece)
          return (
            <a key={index} href={piece.url}>
              {piece.link}
            </a>
          );
        if (piece.to === "code")
          return (
            <a key={index} href={SOURCE_CODE_URL}>
              {piece.link}
            </a>
          );
        return <Fragment key={index}>{pageLink(piece.to, piece.link)}</Fragment>;
      })}
    </p>
  );
}
