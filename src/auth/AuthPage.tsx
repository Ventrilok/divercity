import type { ReactNode } from "react";
import { text } from "../i18n/text";
import "./auth-page.css";

type AuthPageProps = { pinCount: number | null; children: ReactNode };

/** An account page: its form on the left, a picture of the site's map on the right when the page is wide enough. */
export function AuthPage({ pinCount, children }: AuthPageProps) {
  return (
    <main className="auth-page">
      <section className="auth-page-form">
        <div>{children}</div>
      </section>
      {/* Decoration: the same words are on the map and the pins page. */}
      <section className="auth-page-picture" aria-hidden="true">
        <span className="auth-page-credit">{text.attribution}</span>
        <div className="auth-page-caption">
          <strong>{text.authPage.pictureTitle}</strong>
          <span>{text.authPage.pictureText(text.map.title, pinCount)}</span>
        </div>
      </section>
    </main>
  );
}
