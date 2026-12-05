import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AccountButton } from "./auth/AccountButton";
import { hasSignInLinkError } from "./lib/link-error";
import { MapView } from "./map/MapView";
import "./app.css";

const container = document.getElementById("root");
if (!container) {
  throw new Error("Missing #root element in index.html");
}

// Read now: the Supabase client reads and clears the fragment during its own start-up.
const linkExpired = hasSignInLinkError(window.location.hash);
if (linkExpired) {
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
}

createRoot(container).render(
  <StrictMode>
    <MapView />
    <AccountButton linkExpired={linkExpired} />
  </StrictMode>,
);
