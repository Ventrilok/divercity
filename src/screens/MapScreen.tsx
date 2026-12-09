import { useEffect, useRef, useState } from "react";
import { fr } from "../i18n/fr";
import type { LinkedView, MapLink } from "../lib/map-link";
import { useAddressBar } from "../links/useAddressBar";
import { MapView } from "../map/MapView";
import { PinAdd } from "../pins/PinAdd";
import { PinsNotice } from "../pins/PinsNotice";
import { PinsPanel } from "../pins/PinsPanel";
import { PinTypeFilter } from "../pins/PinTypeFilter";
import type { PinsBoard } from "../pins/usePinsPanel";
import { sheetPlace } from "./sheet-place";
import { useScreenTitle } from "./useScreenTitle";
import { useWideScreen } from "./useWideScreen";

type MapScreenProps = {
  board: PinsBoard;
  link: MapLink;
  /** The last view the map reported, kept while another screen is open. */
  view: LinkedView | null;
  onViewChange: (view: LinkedView) => void;
};

export function MapScreen({ board, link, view, onViewChange }: MapScreenProps) {
  useAddressBar(view, board.linkedPinId);
  useScreenTitle(fr.site.name);
  const failed = board.panel.load.status === "failed";
  const retry = failed ? board.retry : null;
  // Wider than a phone, the chosen pin's sheet is a card on the map, and the panel keeps the list.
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
          {fr.site.name}
        </h2>
        <MapView
          markers={board.markers}
          focus={board.focus}
          onFocused={board.focused}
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
          addButton={board.add && <PinAdd {...board.add} />}
          filters={<PinTypeFilter {...board.filter} />}
          notice={(board.notice || failed) && <PinsNotice notice={board.notice} onRetry={retry} />}
          footCard={place.footCard}
          card={place.mapCard}
          onMapTap={board.deselect}
          onMeasureStart={board.fold}
          initialCamera={start.camera}
          initialLayer={start.layer}
          onViewChange={onViewChange}
        />
      </div>
      <PinsPanel {...board.panel} sheet={place.panelSheet} />
    </div>
  );
}
