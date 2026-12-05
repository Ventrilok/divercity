import { useState } from "react";
import { AccountButton } from "./auth/AccountButton";
import { MapView } from "./map/MapView";
import { BOUDRY } from "./map/site";
import { PinsPanel } from "./pins/PinsPanel";
import { usePins } from "./pins/usePins";

export function App({ linkExpired }: { linkExpired: boolean }) {
  const [open, setOpen] = useState(false);
  const { load } = usePins(BOUDRY.id);

  return (
    <div className="app">
      <div className="map-area">
        <MapView />
        <AccountButton linkExpired={linkExpired} />
      </div>
      <PinsPanel
        count={load.status === "loaded" ? load.pins.length : 0}
        open={open}
        onToggle={() => setOpen(!open)}
      />
    </div>
  );
}
