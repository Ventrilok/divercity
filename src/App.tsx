import { useState } from "react";
import { AccountButton } from "./auth/AccountButton";
import { MapView } from "./map/MapView";
import { PinsPanel } from "./pins/PinsPanel";

export function App({ linkExpired }: { linkExpired: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="app">
      <div className="map-area">
        <MapView />
        <AccountButton linkExpired={linkExpired} />
      </div>
      <PinsPanel count={0} open={open} onToggle={() => setOpen(!open)} />
    </div>
  );
}
