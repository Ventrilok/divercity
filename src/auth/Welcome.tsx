import { fr } from "../i18n/fr";
import { StepTitle } from "./StepTitle";

type WelcomeProps = { displayName: string | null; onExplore: () => void };

// The last step of signing up: the account is active and the diver is signed in.
export function Welcome({ displayName, onExplore }: WelcomeProps) {
  return (
    <section className="auth-welcome" aria-labelledby="auth-title">
      <StepTitle>{fr.welcome.title(displayName)}</StepTitle>
      <p>{fr.welcome.text}</p>
      <button type="button" className="button-primary" onClick={onExplore}>
        {fr.welcome.explore}
      </button>
    </section>
  );
}
