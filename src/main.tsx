import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AccountButton } from "./auth/AccountButton";
import { MapView } from "./map/MapView";
import "./app.css";

const container = document.getElementById("root");
if (!container) {
  throw new Error("Missing #root element in index.html");
}

createRoot(container).render(
  <StrictMode>
    <MapView />
    <AccountButton />
  </StrictMode>,
);
