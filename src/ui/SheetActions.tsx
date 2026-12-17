import { useEffect, useRef, type ReactNode } from "react";
import { text } from "../i18n/text";
import { DeleteConfirm } from "./DeleteConfirm";
import { Icon } from "./Icon";

export type RemoveControl = {
  confirming: boolean;
  /** The deletion is under way. */
  removing: boolean;
  onAsk: () => void;
  onKeep: () => void;
  onRemove: () => void;
};

type Props = {
  onEdit: () => void;
  remove: RemoveControl;
  /** Asked before deleting, such as « Supprimer cette épingle ? ». */
  question: string;
  /** Before "Edit", such as "Measure from here". */
  before?: ReactNode;
  /** Between "Edit" and "Delete", such as "Move" and the share button. */
  children?: ReactNode;
};

/**
 * "Edit", the sheet's own buttons and "Delete", or the question that replaces them.
 * After "Keep", the keyboard goes back to "Delete".
 */
export function SheetActions({ onEdit, remove, question, before, children }: Props) {
  const askButton = useRef<HTMLButtonElement>(null);
  const kept = useRef(false);
  const { confirming } = remove;

  useEffect(() => {
    if (confirming || !kept.current) return;
    askButton.current?.focus();
    kept.current = false;
  }, [confirming]);

  if (confirming) {
    return (
      <DeleteConfirm
        question={question}
        removing={remove.removing}
        onRemove={remove.onRemove}
        onKeep={() => {
          kept.current = true;
          remove.onKeep();
        }}
      />
    );
  }
  return (
    <div className="pin-actions">
      {before}
      <button type="button" className="pin-edit button-inverse" onClick={onEdit}>
        <Icon name="edit" />
        {text.pins.edit}
      </button>
      {children}
      <button type="button" ref={askButton} className="pin-ask" onClick={remove.onAsk}>
        {text.pins.remove}
      </button>
    </div>
  );
}
