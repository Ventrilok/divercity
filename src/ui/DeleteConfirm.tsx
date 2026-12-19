import { useEffect, useRef } from "react";
import { text } from "../i18n/text";

type Props = {
  /** Such as « Supprimer cette épingle ? ». */
  question: string;
  /** The deletion is under way: neither answer can be given again. */
  removing: boolean;
  onRemove: () => void;
  onKeep: () => void;
};

/** The question that replaces "Edit" and "Delete" on a sheet; the keyboard lands on it. */
export function DeleteConfirm({ question, removing, onRemove, onKeep }: Props) {
  const sentence = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    sentence.current?.focus();
  }, []);

  return (
    <div className="pin-confirm">
      <p ref={sentence} tabIndex={-1} className="pin-confirm-question">
        {question}
      </p>
      <div className="pin-actions">
        <button type="button" className="pin-keep" disabled={removing} onClick={onKeep}>
          {text.deletion.keep}
        </button>
        <button type="button" className="pin-remove" disabled={removing} onClick={onRemove}>
          {text.deletion.remove}
        </button>
      </div>
    </div>
  );
}
