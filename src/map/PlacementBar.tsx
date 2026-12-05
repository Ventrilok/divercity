import { useEffect, useRef } from "react";
import { fr } from "../i18n/fr";
import "./placement.css";

type Props = {
  onCancel: () => void;
};

export function PlacementBar({ onCancel }: Props) {
  const cancel = useRef<HTMLButtonElement>(null);

  // The keyboard lands inside the bar, so Escape and Enter work at once.
  useEffect(() => {
    cancel.current?.focus();
  }, []);

  return (
    <>
      <section className="placement-bar" aria-label={fr.placement.label}>
        <p>{fr.placement.prompt}</p>
        <button type="button" ref={cancel} onClick={onCancel}>
          {fr.placement.cancel}
        </button>
      </section>
      <span className="placement-crosshair" aria-hidden="true" />
    </>
  );
}
