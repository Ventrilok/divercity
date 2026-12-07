import type { ReactNode } from "react";
import { fr } from "../i18n/fr";
import { SCREEN_PATHS } from "../lib/routes";
import { Link } from "../links/Link";
import "./header.css";
import { LanguageButton } from "./LanguageButton";
import { Logo } from "./Logo";

type AppHeaderProps = {
  nav: ReactNode;
  addButton?: ReactNode;
  theme: ReactNode;
  account: ReactNode;
  /** The ☰ menu, below 768 px. */
  phoneMenu: ReactNode;
};

// The name leads back to the map, the home of the site until a home page is drawn.
export function AppHeader({ nav, addButton, theme, account, phoneMenu }: AppHeaderProps) {
  return (
    <header className="app-header">
      <h1 className="app-name">
        <Link href={SCREEN_PATHS.map} className="brand">
          <Logo />
          {fr.appName}
        </Link>
      </h1>
      {nav}
      {addButton}
      {theme}
      <LanguageButton />
      {account}
      {phoneMenu}
    </header>
  );
}
