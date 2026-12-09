import { useState } from "react";
import { AccountButton } from "./auth/AccountButton";
import { AppHeader } from "./header/AppHeader";
import { useAddressBar } from "./links/useAddressBar";
import { readMapLink, type LinkedView } from "./lib/map-link";
import { MapView } from "./map/MapView";
import { BOUDRY } from "./map/site";
import { PinAdd } from "./pins/PinAdd";
import { PinsPanel } from "./pins/PinsPanel";
import { ThemeButton } from "./theme/ThemeButton";
import { usePinsPanel } from "./pins/usePinsPanel";
import { useNarrowScreen } from "./useNarrowScreen";

type AppProps = { linkExpired: boolean; passwordRecovery: boolean };

export function App({ linkExpired, passwordRecovery }: AppProps) {
  const [link] = useState(() => readMapLink(window.location.search));
  const board = usePinsPanel(BOUDRY.id, link.pinId);
  const [view, setView] = useState<LinkedView | null>(null);
  useAddressBar(view, board.linkedPinId);
  const narrow = useNarrowScreen();
  const add = board.add && <PinAdd place={narrow ? "tool" : "header"} {...board.add} />;

  return (
    <div className="app">
      <AppHeader
        addButton={narrow ? null : add}
        theme={<ThemeButton />}
        account={<AccountButton linkExpired={linkExpired} passwordRecovery={passwordRecovery} />}
      />
      <div className="app-body">
        <div className="map-area">
          <MapView
            markers={board.markers}
            focus={board.focus}
            onMarkerSelect={board.selectMarker}
            placing={board.placing}
            onPlace={board.place}
            onPlaceStart={board.placeStart}
            pinMenu={
              board.editPin &&
              board.askDeletePin && { onEdit: board.editPin, onAskDelete: board.askDeletePin }
            }
            onPinShare={board.sharePin}
            onPlacingCancel={board.cancelPlacing}
            addButton={narrow ? add : null}
            onMapTap={board.deselect}
            onMeasureStart={board.fold}
            initialCamera={link.camera}
            initialLayer={link.layer}
            onViewChange={setView}
          />
        </div>
        <PinsPanel {...board.panel} />
      </div>
    </div>
  );
}
