import { fr } from "../i18n/fr";
import { initials } from "./initials";

type AccountOpenerProps = { displayName: string | null; onOpen: () => void };

// The header button of a signed-in diver: the pseudonym, behind its initials on a phone.
export function AccountOpener({ displayName, onOpen }: AccountOpenerProps) {
  // Until the pseudonym is read, or if it cannot be, the button still has a name.
  const label = displayName ?? fr.account.title;
  return (
    <button
      type="button"
      className="account-button"
      title={label}
      aria-label={label}
      data-initials={initials(displayName)}
      onClick={onOpen}
    >
      <span className="account-name">{label}</span>
    </button>
  );
}
