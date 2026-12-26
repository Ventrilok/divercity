import { useEffect, useState, type FocusEvent, type PointerEvent, type Ref } from "react";
import { Icon } from "./Icon";
import type { IconName } from "./icon-paths";
import "./icon-button.css";

export type IconButtonProps = {
  icon: IconName;
  /** Its full name, for a screen reader and in the label under the mouse or the keyboard. */
  name: string;
  /** A short word under the icon on a touch screen, which has no label. */
  word?: string;
  tone?: "dark" | "danger";
} & (
  | {
      onPress: () => void;
      ref?: Ref<HTMLButtonElement>;
      /** On or off, for a button that a second press undoes. */
      pressed?: boolean;
    }
  /** An address outside DiverCity: a link, which opens in a new tab. */
  | { href: string }
);

// In the top layer, so that neither the panel, the map nor the card cuts it.
const raise = (label: HTMLElement | null) => {
  label?.togglePopover(true);
};

/** Escape hides the label. */
function useEscapeLabel(labelled: boolean, setLabelled: (labelled: boolean) => void) {
  useEffect(() => {
    if (!labelled) return;
    // On the document, as the mouse may show the label while the keyboard is elsewhere.
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      // Taken: the same key on the window closes the sheet.
      event.preventDefault();
      setLabelled(false);
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [labelled, setLabelled]);
}

/** A round button, or link, with its icon alone: its name shows in a small label, which Escape hides. */
export function IconButton({ icon, name, word, tone, ...does }: IconButtonProps) {
  const [labelled, setLabelled] = useState(false);
  useEscapeLabel(labelled, setLabelled);

  const look = {
    className: "icon-button",
    "data-tone": tone,
    "aria-label": name,
    onPointerEnter: (event: PointerEvent) => setLabelled(event.pointerType === "mouse"),
    onPointerLeave: () => setLabelled(false),
    onFocus: (event: FocusEvent) => {
      if (event.currentTarget.matches(":focus-visible")) setLabelled(true);
    },
    onBlur: () => setLabelled(false),
  };
  const content = (
    <>
      <span className="icon-button-disc">
        <Icon name={icon} />
      </span>
      {word && <span className="icon-button-word">{word}</span>}
      {labelled && (
        <span ref={raise} popover="manual" className="icon-button-label">
          {name}
        </span>
      )}
    </>
  );
  if ("href" in does) {
    return (
      <a {...look} href={does.href} target="_blank" rel="noopener noreferrer">
        {content}
      </a>
    );
  }
  return (
    <button
      {...look}
      type="button"
      ref={does.ref}
      aria-pressed={does.pressed}
      onClick={does.onPress}
    >
      {content}
    </button>
  );
}
