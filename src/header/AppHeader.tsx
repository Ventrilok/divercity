import type { ReactNode } from "react";
import { fr } from "../i18n/fr";
import "./header.css";
import { LanguageButton } from "./LanguageButton";
import { Logo } from "./Logo";

export function AppHeader({ account }: { account: ReactNode }) {
  return (
    <header className="app-header">
      <Logo />
      <h1 className="app-name">{fr.appName}</h1>
      <span className="header-separator" aria-hidden="true" />
      <div className="site">
        <span className="site-name">{fr.site.name}</span>
        <span className="site-lake">{fr.site.lake}</span>
      </div>
      <LanguageButton />
      {account}
    </header>
  );
}
