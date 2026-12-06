import { useEffect, useRef } from "react";
import { fr } from "../i18n/fr";

export type PinAddProps = {
  /** Changes each time focus must come back to the button. */
  focusKey: number;
  onAdd: () => void;
  /** Called once the button took the focus: the request is spent. */
  onFocused: () => void;
};

type Props = PinAddProps & {
  /** "header" is a labelled button; "tool" is a plus in the map's tools. */
  place: "header" | "tool";
};

export function PinAdd({ place, focusKey, onAdd, onFocused }: Props) {
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (focusKey === 0 || !button.current) return;
    button.current.focus();
    onFocused();
  }, [focusKey, onFocused]);

  if (place === "tool") {
    return (
      <button
        type="button"
        ref={button}
        className="pin-add-tool"
        aria-label={fr.pins.add}
        title={fr.pins.add}
        onClick={onAdd}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M10 4v12M4 10h12" fill="none" stroke="currentColor" strokeWidth="2.2" />
        </svg>
      </button>
    );
  }
  return (
    <button type="button" ref={button} className="button-primary pin-add" onClick={onAdd}>
      {fr.pins.add}
    </button>
  );
}
