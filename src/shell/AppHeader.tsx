import type { ReactNode } from "react";
import { fr } from "../i18n/fr";
import "./header.css";
import { LanguageButton } from "./LanguageButton";
import { Logo } from "./Logo";

type AppHeaderProps = {
  nav: ReactNode;
  addButton?: ReactNode;
  theme: ReactNode;
  account: ReactNode;
};

export function AppHeader({ nav, addButton, theme, account }: AppHeaderProps) {
  return (
    <header className="app-header">
      <Logo />
      <h1 className="app-name">{fr.appName}</h1>
      <span className="header-separator" aria-hidden="true" />
      <div className="site">
        <span className="site-name">{fr.site.name}</span>
        <span className="site-lake">{fr.site.lake}</span>
      </div>
      {nav}
      {addButton}
      {theme}
      <LanguageButton />
      {account}
    </header>
  );
}
