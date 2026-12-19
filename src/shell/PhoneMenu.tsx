import { useId, useRef, type MouseEvent, type ReactNode } from "react";
import { text } from "../i18n/text";
import type { Screen } from "../lib/routes";
import { Icon } from "../ui/Icon";
import { MainNav } from "./MainNav";

type PhoneMenuProps = { screen: Screen | null; theme: ReactNode };

/** Below 768 px, the ☰ menu: the site's pages and the theme, which the side menu holds from there. */
export function PhoneMenu({ screen, theme }: PhoneMenuProps) {
  const menuId = useId();
  const headingId = useId();
  const menu = useRef<HTMLDivElement>(null);
  // A link followed or a theme chosen closes the menu.
  const closeOnChoice = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target instanceof Element && event.target.closest("a, button")) {
      menu.current?.hidePopover();
    }
  };

  return (
    <div className="phone-menu">
      <button
        type="button"
        className="phone-menu-button"
        aria-label={text.phoneMenu.button}
        popoverTarget={menuId}
      >
        <Icon name="menu" />
      </button>
      <div
        ref={menu}
        id={menuId}
        popover="auto"
        className="header-menu phone-menu-list"
        onClick={closeOnChoice}
      >
        <MainNav screen={screen} />
        <p className="phone-menu-heading" id={headingId}>
          {text.theme.heading}
        </p>
        <div role="group" className="phone-menu-themes" aria-labelledby={headingId}>
          {theme}
        </div>
      </div>
    </div>
  );
}
