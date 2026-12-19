import { useId, type ReactNode } from "react";
import type { Language } from "../i18n/languages";
import { text } from "../i18n/text";
import { HOW_IT_WORKS_ANCHOR, SCREEN_PATHS, type Screen } from "../lib/routes";
import { Icon } from "../ui/Icon";
import { LanguageButton } from "./LanguageButton";
import "./menu-more.css";
import { ProfileEntry } from "./ProfileEntry";
import { SideMenuEntry } from "./SideMenuEntry";

export type MenuMoreProps = {
  screen: Screen | null;
  /** Icons alone: no heading, no language and no theme. */
  narrow: boolean;
  /** The list of themes, which the shell does not know. */
  theme: ReactNode;
  displayName: string | null;
  /** `undefined` until the stored session has been read. */
  signedIn: boolean | undefined;
  onChooseLanguage: (language: Language) => void;
};

function Information({ screen, narrow }: Pick<MenuMoreProps, "screen" | "narrow">) {
  const headingId = useId();
  return (
    <div className="menu-group">
      {!narrow && (
        <p id={headingId} className="menu-heading">
          {text.menu.information}
        </p>
      )}
      <ul className="side-menu-list" aria-labelledby={narrow ? undefined : headingId}>
        <SideMenuEntry
          href={`${SCREEN_PATHS.about}#${HOW_IT_WORKS_ANCHOR}`}
          icon="help"
          label={text.menu.howToContribute}
        />
        <SideMenuEntry
          href={SCREEN_PATHS.about}
          icon="info"
          label={text.screens.titles.about}
          current={screen === "about"}
        />
        <SideMenuEntry
          href={SCREEN_PATHS.contact}
          icon="mail"
          label={text.screens.titles.contact}
          current={screen === "contact"}
        />
      </ul>
    </div>
  );
}

/** What the menu holds besides the map and the pins: the site's pages, the language, the theme and the profile. */
export function MenuMore(props: MenuMoreProps) {
  const { screen, narrow } = props;
  return (
    <>
      <Information screen={screen} narrow={narrow} />
      {!narrow && (
        <div className="menu-group">
          <div className="menu-setting">
            <Icon name="globe" />
            <LanguageButton onChoose={props.onChooseLanguage} />
          </div>
          <div className="menu-setting">
            <Icon name="halfDisc" className="menu-theme-icon" />
            {props.theme}
          </div>
        </div>
      )}
      {props.signedIn && (
        <ul className="side-menu-list menu-group">
          <ProfileEntry screen={screen} narrow={narrow} displayName={props.displayName} />
        </ul>
      )}
    </>
  );
}
