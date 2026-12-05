import { useEffect, useRef } from "react";
import { fr } from "../i18n/fr";

type Props = {
  /** The deletion is under way: neither answer can be given again. */
  removing: boolean;
  onRemove: () => void;
  onKeep: () => void;
};

/** The question that replaces "Edit" and "Delete" on the sheet; the keyboard lands on it. */
export function DeleteConfirm({ removing, onRemove, onKeep }: Props) {
  const question = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    question.current?.focus();
  }, []);

  return (
    <div className="pin-confirm">
      <p ref={question} tabIndex={-1} className="pin-confirm-question">
        {fr.deletion.confirm}
      </p>
      <div className="pin-actions">
        <button type="button" className="pin-remove" disabled={removing} onClick={onRemove}>
          {fr.deletion.remove}
        </button>
        <button type="button" className="pin-keep" disabled={removing} onClick={onKeep}>
          {fr.deletion.keep}
        </button>
      </div>
    </div>
  );
}
