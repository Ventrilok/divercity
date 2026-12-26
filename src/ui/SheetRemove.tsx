import { useEffect, useRef } from "react";
import { text } from "../i18n/text";
import { DeleteConfirm } from "./DeleteConfirm";
import { Icon } from "./Icon";
import type { RemoveControl } from "./SheetActions";

type Props = {
  remove: RemoveControl;
  /** Asked before deleting, such as « Supprimer cette épingle ? ». */
  question: string;
};

/**
 * « Supprimer » at the foot of the sheet, away from the everyday actions, or the question that replaces it. After
 * « Garder », the keyboard goes back to it.
 */
export function SheetRemove({ remove, question }: Props) {
  const ask = useRef<HTMLButtonElement>(null);
  const kept = useRef(false);

  useEffect(() => {
    if (remove.confirming || !kept.current) return;
    ask.current?.focus();
    kept.current = false;
  }, [remove.confirming]);

  if (remove.confirming) {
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
    <button ref={ask} type="button" className="pin-remove-link" onClick={remove.onAsk}>
      <Icon name="bin" />
      {text.pins.remove}
    </button>
  );
}
