import { useState } from "react";
import { text } from "../i18n/text";
import { ProfileRow } from "../ui/ProfileRow";
import { DisplayNameForm } from "./DisplayNameForm";

export type DisplayNameRowProps = {
  userId: string;
  displayName: string | null;
  onRenamed: (displayName: string) => void;
};

type RowState = { open: boolean; onOpenChange: (open: boolean) => void };

/** The pseudonym's row of the profile; once saved, the row closes and says so under it. */
export function DisplayNameRow({
  open,
  onOpenChange,
  onRenamed,
  ...form
}: DisplayNameRowProps & RowState) {
  const [saved, setSaved] = useState(false);
  return (
    <>
      <ProfileRow
        id="display-name"
        label={text.account.displayName}
        summary={form.displayName ?? ""}
        open={open}
        onOpenChange={(next) => {
          setSaved(false);
          onOpenChange(next);
        }}
      >
        <DisplayNameForm
          {...form}
          onSaved={(name) => {
            onRenamed(name);
            setSaved(true);
            onOpenChange(false);
          }}
          onCancel={() => onOpenChange(false)}
        />
      </ProfileRow>
      {saved && (
        <p id="account-message" role="status" className="profile-row-note">
          {text.account.saved}
        </p>
      )}
    </>
  );
}
