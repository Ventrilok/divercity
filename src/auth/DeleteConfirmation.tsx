import type { Ref } from "react";
import { text } from "../i18n/text";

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
      <h3 id="delete-title">{text.account.deleteTitle}</h3>
      <p>{text.account.deleteExplain}</p>
      <div className="profile-form-actions">
        <button
          ref={keepRef}
          type="button"
          className="button-secondary"
          disabled={deleting}
          onClick={onKeep}
        >
          {text.account.deleteKeep}
        </button>
        <button type="button" className="button-danger" disabled={deleting} onClick={onDelete}>
          {text.account.deleteConfirm}
        </button>
      </div>
      {failed && <p role="alert">{text.account.deleteFailed}</p>}
    </div>
  );
}
