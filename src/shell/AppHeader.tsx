import type { ReactNode } from "react";
import { text } from "../i18n/text";
import { SCREEN_PATHS } from "../lib/routes";
import { Link } from "../links/Link";
import "./header.css";
import { Logo } from "./Logo";

type AppHeaderProps = {
  search: ReactNode;
  account: ReactNode;
};

// The name leads back to the map, the home of the site until a home page is drawn.
export function AppHeader({ search, account }: AppHeaderProps) {
  return (
    <header className="app-header">
      <h1 className="app-name">
        <Link href={SCREEN_PATHS.map} className="brand">
          <Logo />
          {text.appName}
        </Link>
      </h1>
      {search}
      {account}
    </header>
  );
}
