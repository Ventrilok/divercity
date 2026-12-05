import { useEffect, useRef } from "react";
import { fr } from "../i18n/fr";
import "./placement.css";

type Props = {
  onCentre: () => void;
  onCancel: () => void;
};

export function PlacementBar({ onCentre, onCancel }: Props) {
  const centre = useRef<HTMLButtonElement>(null);

  // The keyboard lands on the one action that needs no pointer.
  useEffect(() => {
    centre.current?.focus();
  }, []);

  return (
    <>
      <section className="placement-bar" aria-label={fr.placement.label}>
        <p>{fr.placement.prompt}</p>
        <button type="button" ref={centre} onClick={onCentre}>
          {fr.placement.centre}
        </button>
        <button type="button" onClick={onCancel}>
          {fr.placement.cancel}
        </button>
      </section>
      <span className="placement-crosshair" aria-hidden="true" />
    </>
  );
}
