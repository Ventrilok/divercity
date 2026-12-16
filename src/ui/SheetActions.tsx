import { useEffect, useRef, useState, type ReactNode } from "react";
import { fr } from "../i18n/fr";
import { DeleteConfirm } from "./DeleteConfirm";
import { Icon } from "./Icon";
import { MoreButton } from "./MoreButton";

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
  /** Between "Edit" and "…", such as "Move" and the share button. */
  children?: ReactNode;
};

/**
 * "Edit", the sheet's own buttons and "Delete", or the question that replaces them. "Delete" waits behind "…".
 * After "Keep", the keyboard goes back to "Delete".
 */
export function SheetActions({ onEdit, remove, question, before, children }: Props) {
  const askButton = useRef<HTMLButtonElement>(null);
  const kept = useRef(false);
  const [moreOpen, setMoreOpen] = useState(false);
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
    <div className="pin-actions" data-more={moreOpen}>
      {before}
      <button type="button" className="pin-edit button-inverse" onClick={onEdit}>
        <Icon name="edit" />
        {fr.pins.edit}
      </button>
      {children}
      <MoreButton open={moreOpen} onToggle={() => setMoreOpen(!moreOpen)} />
      <button type="button" ref={askButton} className="pin-ask" onClick={remove.onAsk}>
        {fr.pins.remove}
      </button>
    </div>
  );
}
