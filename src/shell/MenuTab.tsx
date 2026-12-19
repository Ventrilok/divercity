import { useEffect, useId, useRef, type MouseEvent } from "react";
import { text } from "../i18n/text";
import type { Screen } from "../lib/routes";
import { Icon } from "../ui/Icon";
import { giveFocusBack } from "./give-focus-back";
import { MenuMore, type MenuMoreProps } from "./MenuMore";
import "./menu-panel.css";

const WIDER_THAN_A_PHONE = matchMedia("(min-width: 768px)");
const ITS_PAGES: ReadonlySet<Screen | null> = new Set<Screen>(["about", "contact", "profile"]);

// A link followed in place, not one opened in a tab. The page it opens takes the focus.
function closeOnPage(event: MouseEvent<HTMLElement>) {
  if (event.defaultPrevented) event.currentTarget.hidePopover();
}

/** The last tab: a panel above the tabs with all the side menu holds besides the map and the pins. */
export function MenuTab(props: Omit<MenuMoreProps, "narrow">) {
  const panelId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  // Left open but not shown in a wider window, it would take the next Escape.
  useEffect(() => {
    const close = () => panel.current?.hidePopover();
    WIDER_THAN_A_PHONE.addEventListener("change", close);
    return () => WIDER_THAN_A_PHONE.removeEventListener("change", close);
  }, []);

  return (
    <>
      <button
        ref={button}
        type="button"
        className="tab-bar-entry"
        popoverTarget={panelId}
        aria-current={ITS_PAGES.has(props.screen) ? "page" : undefined}
      >
        <span className="tab-bar-icon">
          <Icon name="menu" />
        </span>
        {text.menu.label}
      </button>
      <div
        ref={panel}
        id={panelId}
        popover="auto"
        className="menu-panel"
        onClick={closeOnPage}
        onToggle={(event) => giveFocusBack(event, button)}
      >
        <MenuMore {...props} narrow={false} />
      </div>
    </>
  );
}
