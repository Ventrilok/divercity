import { useEffect, useRef, useState } from "react";
import { text } from "../i18n/text";
import { AddChoices } from "./AddChoices";
import { Icon } from "./Icon";
import type { MenuItem } from "./menu-focus";

type Props = {
  choices: readonly MenuItem[];
  /** Back from a new pin's or site's form given up: the keyboard returns to the button. */
  takeFocus: boolean;
  /** The button took the keyboard: the request is spent. */
  onFocused: () => void;
};

/**
 * « + Ajouter » in the map's tools: an orange pill with its word over a wide map, an orange « + » over a narrow one.
 * It opens a menu of what can be added; a choice, Escape, a press outside or Tab out of the menu closes it.
 */
export function AddMenu({ choices, takeFocus, onFocused }: Props) {
  const area = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!takeFocus || !button.current) return;
    button.current.focus();
    onFocused();
  }, [takeFocus, onFocused]);

  return (
    <div
      ref={area}
      className="add-menu"
      onBlur={(event) => {
        // A click does not always focus what it presses: only a focus moved out of the menu closes it.
        const to = event.relatedTarget;
        if (to && !event.currentTarget.contains(to)) close();
      }}
    >
      <button
        type="button"
        ref={button}
        className="add-tool"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(event) => {
          // Escape gives the focus back to the button, even where a click does not focus it.
          event.currentTarget.focus();
          setOpen(!open);
        }}
      >
        <Icon name="plus" />
        <span className="add-label">{text.add.button}</span>
      </button>
      {open && <AddChoices choices={choices} area={area} onClose={close} />}
    </div>
  );
}
