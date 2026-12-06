import type { Ref } from "react";
import { fr } from "../i18n/fr";

type DeleteConfirmationProps = {
  deleting: boolean;
  failed: boolean;
  keepRef: Ref<HTMLButtonElement>;
  onDelete: () => void;
  onKeep: () => void;
};

export function DeleteConfirmation({
  deleting,
  failed,
  keepRef,
  onDelete,
  onKeep,
}: DeleteConfirmationProps) {
  return (
    <div className="delete-account" role="group" aria-labelledby="delete-title">
      <h3 id="delete-title">{fr.account.deleteTitle}</h3>
      <p>{fr.account.deleteExplain}</p>
      <button type="button" className="button-danger" disabled={deleting} onClick={onDelete}>
        {fr.account.deleteConfirm}
      </button>
      <button
        ref={keepRef}
        type="button"
        className="button-secondary"
        disabled={deleting}
        onClick={onKeep}
      >
        {fr.account.deleteKeep}
      </button>
      {failed && <p role="alert">{fr.account.deleteFailed}</p>}
    </div>
  );
}
