import type { RefObject } from "react";
import { text } from "../i18n/text";
import { stepFocus, useMenuFocus, type MenuItem } from "./menu-focus";
import "./menu.css";

type Props = {
  choices: readonly MenuItem[];
  /** The button and its menu: a press there is not a press outside. */
  area: RefObject<HTMLDivElement | null>;
  onClose: () => void;
};

/** The menu of « + Ajouter », under it. Its items take the arrow keys, not Tab: Tab leaves the menu. */
export function AddChoices({ choices, area, onClose }: Props) {
  useMenuFocus(area, onClose);
  return (
    <div role="menu" aria-label={text.add.button} className="map-menu" onKeyDown={stepFocus}>
      {choices.map((choice) => (
        <button
          key={choice.label}
          type="button"
          role="menuitem"
          tabIndex={-1}
          className="map-menu-item"
          onClick={() => {
            onClose();
            choice.onChoose();
          }}
        >
          {choice.label}
        </button>
      ))}
    </div>
  );
}
