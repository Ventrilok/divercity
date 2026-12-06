import { fr } from "../i18n/fr";
import { initials } from "./initials";

type AccountOpenerProps = { signedIn: boolean; displayName: string | null; onOpen: () => void };

// The header button: « Se connecter » for a visitor, the pseudonym for a signed-in diver.
export function AccountOpener({ signedIn, displayName, onOpen }: AccountOpenerProps) {
  // Until the pseudonym is read, or if it cannot be, the button still has a name.
  const label = displayName ?? fr.account.title;
  return signedIn ? (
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
  ) : (
    <button type="button" className="account-button button-secondary" onClick={onOpen}>
      {fr.auth.signIn}
    </button>
  );
}
