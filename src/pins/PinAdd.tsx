import { useEffect, useRef } from "react";
import { fr } from "../i18n/fr";
import { Icon } from "../ui/Icon";

export type PinAddProps = {
  /** Changes each time focus must come back to the button. */
  focusKey: number;
  onAdd: () => void;
  /** Called once the button took the focus: the request is spent. */
  onFocused: () => void;
};

/** In the map's tools: an orange pill with its words over a wide map, an orange « + » over a narrow one. */
export function PinAdd({ focusKey, onAdd, onFocused }: PinAddProps) {
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (focusKey === 0 || !button.current) return;
    button.current.focus();
    onFocused();
  }, [focusKey, onFocused]);

  return (
    <button type="button" ref={button} className="pin-add-tool" onClick={onAdd}>
      <Icon name="plus" />
      <span className="pin-add-label">{fr.pins.add}</span>
    </button>
  );
}
