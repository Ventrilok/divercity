import { useEffect, useRef, type ReactNode } from "react";
import { fr } from "../i18n/fr";
import { DeleteConfirm } from "./DeleteConfirm";

export type RemoveControl = {
  confirming: boolean;
  /** The deletion of this pin is under way. */
  removing: boolean;
  onAsk: () => void;
  onKeep: () => void;
  onRemove: () => void;
};

export type SheetActionsProps = { onEdit: () => void; remove: RemoveControl };

/** "Edit" and "Delete", or the question that replaces them. After "Keep", the keyboard goes back to "Delete". */
export function SheetActions({
  onEdit,
  remove,
  children,
}: SheetActionsProps & { children: ReactNode }) {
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
      {children}
      <button type="button" className="pin-edit" onClick={onEdit}>
        {fr.pins.edit}
      </button>
      <button type="button" ref={askButton} className="pin-ask" onClick={remove.onAsk}>
        {fr.pins.remove}
      </button>
    </div>
  );
}
