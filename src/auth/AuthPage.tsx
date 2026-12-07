import type { ReactNode } from "react";
import { fr } from "../i18n/fr";
import "./auth-page.css";

type AuthPageProps = { pinCount: number | null; children: ReactNode };

/** An account page: its form on the left, a picture of the site's map on the right from 900 px. */
export function AuthPage({ pinCount, children }: AuthPageProps) {
  return (
    <main className="auth-page">
      <section className="auth-page-form">
        <div>{children}</div>
      </section>
      {/* Decoration: the same words are on the map and the pins page. */}
      <section className="auth-page-picture" aria-hidden="true">
        <span className="auth-page-credit">{fr.attribution}</span>
        <div className="auth-page-caption">
          <strong>{fr.authPage.pictureTitle}</strong>
          <span>{fr.authPage.pictureText(fr.site.name, pinCount)}</span>
        </div>
      </section>
    </main>
  );
}
