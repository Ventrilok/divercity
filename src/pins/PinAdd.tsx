import { useEffect, useRef } from "react";
import { fr } from "../i18n/fr";

type Props = {
  userId: string | null | undefined;
  /** Changes each time focus must come back to the button. */
  focusKey: number;
  onAdd: () => void;
};

// Nothing while the session is unknown: a signed-in diver must not see the sign-in text flash by.
export function PinAdd({ userId, focusKey, onAdd }: Props) {
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (focusKey > 0) button.current?.focus();
  }, [focusKey]);

  if (userId === undefined) return null;
  if (userId === null) return <p>{fr.pins.signInToEdit}</p>;
  return (
    <button type="button" ref={button} className="pin-add" onClick={onAdd}>
      {fr.pins.add}
    </button>
  );
}
