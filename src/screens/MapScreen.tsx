import { useEffect, useRef, useState } from "react";
import { fr } from "../i18n/fr";
import type { LakeTiles } from "../lib/lake-tiles";
import type { LinkedView, MapLink } from "../lib/map-link";
import { useAddressBar } from "../links/useAddressBar";
import { MapView } from "../map/MapView";
import { PinAdd } from "../pins/PinAdd";
import { PinsNotice } from "../pins/PinsNotice";
import { PinsPanel } from "../pins/PinsPanel";
import { PinTypeFilter } from "../pins/PinTypeFilter";
import { ShareAnnouncement } from "../pins/ShareStatus";
import type { PinsBoard } from "../pins/usePinsPanel";
import { sheetPlace } from "./sheet-place";
import { useScreenTitle } from "./useScreenTitle";
import { useWideScreen } from "./useWideScreen";

type MapScreenProps = {
  board: PinsBoard;
  lakes: readonly LakeTiles[];
  link: MapLink;
  /** The last view the map reported, kept while another screen is open. */
  view: LinkedView | null;
  onViewChange: (view: LinkedView) => void;
};

// « Modifier » and « Supprimer » in a pin's menu, for a signed-in diver only.
const pinMenuOf = ({ editPin, askDeletePin }: PinsBoard) =>
  editPin && askDeletePin && { onEdit: editPin, onAskDelete: askDeletePin };

export function MapScreen({ board, lakes, link, view, onViewChange }: MapScreenProps) {
  useAddressBar(view, board.linkedPinId);
  useScreenTitle(fr.map.title);
  const failed = board.load.status === "failed";
  const retry = failed ? board.retry : null;
  const place = sheetPlace(board.panel, useWideScreen());
  const heading = useRef<HTMLHeadingElement>(null);
  // Arriving by a link of the page just left, the keyboard lands on the map's title rather than nowhere; a sheet
  // opened on arrival keeps it.
  useEffect(() => {
    if (document.activeElement === document.body) heading.current?.focus();
  }, []);
  // Back from another screen, the map opens where it was left; on arrival, where the link says.
  const [start] = useState(() => ({
    camera: view ?? link.camera,
    layer: view?.layer ?? link.layer,
  }));

  return (
    <div className="app-body">
      <div className="map-area">
        <h2 ref={heading} tabIndex={-1} className="visually-hidden">
          {fr.map.title}
        </h2>
        <MapView
          markers={board.markers}
          focus={board.focus}
          onFocused={board.focused}
          onMarkerSelect={board.selectMarker}
          placing={board.placing}
          onPlace={board.place}
          onPlaceStart={board.placeStart}
          pinMenu={pinMenuOf(board)}
          onPinShare={board.sharePin}
          onPlacingCancel={board.cancelPlacing}
          addButton={board.add && <PinAdd {...board.add} />}
          filters={<PinTypeFilter {...board.filter} />}
          notice={(board.notice || failed) && <PinsNotice notice={board.notice} onRetry={retry} />}
          footCard={place.footCard}
          card={place.mapCard}
          onMapTap={board.deselect}
          onMeasureStart={board.fold}
          lakes={lakes}
          initialCamera={start.camera}
          initialLayer={start.layer}
          onViewChange={onViewChange}
        />
      </div>
      <ShareAnnouncement status={board.shareStatus} />
      <PinsPanel {...board.panel} sheet={place.panelSheet} />
    </div>
  );
}
