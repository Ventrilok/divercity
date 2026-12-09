import { useEffect, useRef, useState, type ReactNode } from "react";
import { fr } from "../i18n/fr";
import { Icon } from "../ui/Icon";
import { DeleteConfirm } from "./DeleteConfirm";
import { MoreButton } from "./MoreButton";

export type RemoveControl = {
  confirming: boolean;
  /** The deletion of this pin is under way. */
  removing: boolean;
  onAsk: () => void;
  onKeep: () => void;
  onRemove: () => void;
};

export type SheetActionsProps = {
  onEdit: () => void;
  onMove: () => void;
  remove: RemoveControl;
};

/**
 * "Edit", "Move", the share button and "Delete", or the question that replaces them. "Delete" waits behind "…".
 * After "Keep", the keyboard goes back to "Delete".
 */
export function SheetActions({
  onEdit,
  onMove,
  remove,
  children,
}: SheetActionsProps & { children: ReactNode }) {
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
      <button type="button" className="pin-edit button-inverse" onClick={onEdit}>
        <Icon name="edit" />
        {fr.pins.edit}
      </button>
      <button type="button" className="pin-move-pin button-secondary" onClick={onMove}>
        <Icon name="move" />
        {fr.pins.move}
      </button>
      {children}
      <MoreButton open={moreOpen} onToggle={() => setMoreOpen(!moreOpen)} />
      <button type="button" ref={askButton} className="pin-ask" onClick={remove.onAsk}>
        {fr.pins.remove}
      </button>
    </div>
  );
}
