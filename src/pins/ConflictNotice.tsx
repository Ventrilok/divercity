import { fr } from "../i18n/fr";
import type { Conflict } from "./panel-state";

export function ConflictNotice({ conflict }: { conflict: Conflict }) {
  if (conflict.kind === "deleted") return <p role="alert">{fr.editor.deletedMeanwhile}</p>;
  const names = conflict.fields.map((field) => fr.editor.fieldNames[field]);
  return <p role="alert">{fr.editor.changed(names.join(", "))}</p>;
}
