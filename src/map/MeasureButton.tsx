import { fr } from "../i18n/fr";
import "./measure.css";

export function MeasureButton({ onStart }: { onStart: () => void }) {
  return (
    <button type="button" className="measure-button" onClick={onStart}>
      {fr.measure.start}
    </button>
  );
}
