import { AccountButton } from "./auth/AccountButton";
import { MapView } from "./map/MapView";
import { BOUDRY } from "./map/site";
import { PinsPanel } from "./pins/PinsPanel";
import { usePinsPanel } from "./pins/usePinsPanel";

export function App({ linkExpired }: { linkExpired: boolean }) {
  const board = usePinsPanel(BOUDRY.id);

  return (
    <div className="app">
      <div className="map-area">
        <MapView
          markers={board.markers}
          focus={board.focus}
          onMarkerSelect={board.selectMarker}
          placing={board.placing}
          onPlace={board.place}
          onPlacingCancel={board.cancelPlacing}
        />
        <AccountButton linkExpired={linkExpired} />
      </div>
      <PinsPanel {...board.panel} />
    </div>
  );
}
