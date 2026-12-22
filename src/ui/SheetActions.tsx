import { useEffect, useRef } from "react";
import { text } from "../i18n/text";
import { DeleteConfirm } from "./DeleteConfirm";
import { IconButton, type IconButtonProps } from "./IconButton";

export type RemoveControl = {
  confirming: boolean;
  /** The deletion is under way. */
  removing: boolean;
  onAsk: () => void;
  onKeep: () => void;
  onRemove: () => void;
};

export type SheetAction = Omit<IconButtonProps, "ref"> & { word: string };

type Props = {
  actions: readonly SheetAction[];
  /** `null` for a visitor. */
  remove: RemoveControl | null;
  /** Asked before deleting, such as « Supprimer cette épingle ? ». */
  question: string;
};

/**
 * Every action of a sheet in one row of icons, "Delete" last, or the question that replaces them.
 * After "Keep", the keyboard goes back to "Delete".
 */
export function SheetActions({ actions, remove, question }: Props) {
  const askButton = useRef<HTMLButtonElement>(null);
  const kept = useRef(false);
  const confirming = remove?.confirming ?? false;

  useEffect(() => {
    if (confirming || !kept.current) return;
    askButton.current?.focus();
    kept.current = false;
  }, [confirming]);

  if (remove?.confirming) {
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
    <div className="sheet-actions">
      {actions.map((action) => (
        <IconButton key={action.icon} {...action} />
      ))}
      {remove && (
        <IconButton
          ref={askButton}
          icon="bin"
          name={text.pins.remove}
          word={text.sheetWords.remove}
          tone="danger"
          onPress={remove.onAsk}
        />
      )}
    </div>
  );
}
