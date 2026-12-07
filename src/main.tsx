import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { hasSignInLinkError } from "./lib/link-error";
import { isPasswordRecoveryLink } from "./lib/recovery-link";
import { homeRedirect } from "./lib/routes";
import { startTheme } from "./theme/theme-store";
import "./theme/tokens.css";
import "./fonts.css";
import "./app.css";

const container = document.getElementById("root");
if (!container) {
  throw new Error("Missing #root element in index.html");
}

// Before the app reads the address: the root leads to the map, links sent before the screens had
// addresses included. The fragment goes along, for the sign-in links.
const home = homeRedirect(window.location);
if (home !== null) window.history.replaceState(null, "", home);

// Read now: the Supabase client reads and clears the fragment during its own start-up.
const linkExpired = hasSignInLinkError(window.location.hash);
if (linkExpired) {
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
}

// The fragment stays: supabase-js takes the reset session from it.
const passwordRecovery = isPasswordRecoveryLink(window.location.hash);

startTheme();

createRoot(container).render(
  <StrictMode>
    <App linkExpired={linkExpired} passwordRecovery={passwordRecovery} />
  </StrictMode>,
);
