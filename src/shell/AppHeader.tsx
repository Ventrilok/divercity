import type { ReactNode } from "react";
import type { Language } from "../i18n/languages";
import { text } from "../i18n/text";
import { SCREEN_PATHS } from "../lib/routes";
import { Link } from "../links/Link";
import "./header.css";
import { LanguageButton } from "./LanguageButton";
import { Logo } from "./Logo";

type AppHeaderProps = {
  search: ReactNode;
  nav: ReactNode;
  theme: ReactNode;
  account: ReactNode;
  /** The ☰ menu, below 768 px. */
  phoneMenu: ReactNode;
  /** The diver picks a language in the top bar. */
  onChooseLanguage: (language: Language) => void;
};

// The name leads back to the map, the home of the site until a home page is drawn.
export function AppHeader({
  search,
  nav,
  theme,
  account,
  phoneMenu,
  onChooseLanguage,
}: AppHeaderProps) {
  return (
    <header className="app-header">
      <h1 className="app-name">
        <Link href={SCREEN_PATHS.map} className="brand">
          <Logo />
          {text.appName}
        </Link>
      </h1>
      {search}
      {nav}
      {theme}
      <LanguageButton onChoose={onChooseLanguage} />
      {account}
      {phoneMenu}
    </header>
  );
}
