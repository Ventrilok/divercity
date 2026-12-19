import { useEffect, useRef, useState } from "react";
import { text } from "../i18n/text";
import type { LakeTiles } from "../lib/lake-tiles";
import type { LinkedView, MapLayer, MapLink } from "../lib/map-link";
import { useAddressBar } from "../links/useAddressBar";
import { MapView } from "../map/MapView";
import { PinsNotice } from "../pins/PinsNotice";
import { PinsPanel } from "../pins/PinsPanel";
import { PinTypeFilter } from "../pins/PinTypeFilter";
import { ShareAnnouncement } from "../pins/ShareStatus";
import type { PinsBoard } from "../pins/usePinsPanel";
import type { SitesState } from "../sites/useSites";
import type { MapChoice } from "./pin-results";
import { sheetPlace } from "./sheet-place";
import { useScreenTitle } from "./useScreenTitle";
import { useMapChoice } from "./useSearch";
import { useSitesOnMap } from "./useSitesOnMap";
import { useWideScreen } from "./useWideScreen";

type MapScreenProps = {
  board: PinsBoard;
  lakes: readonly LakeTiles[];
  sites: SitesState;
  /** Only a signed-in diver may change a site; `undefined` while the session is unknown. */
  signedIn: boolean | undefined;
  link: MapLink;
  /** The view saved with the diver's account; `null` signed out, or while the session is unknown. */
  savedLayer: MapLayer | null;
  /** The last view the map reported, kept while another screen is open. */
  view: LinkedView | null;
  onViewChange: (view: LinkedView) => void;
  /** A search result chosen on any page: the map opens it once, then calls `onChosen`. */
  choice: MapChoice | null;
  onChosen: () => void;
};

// « Modifier » and « Supprimer » in a pin's menu, for a signed-in diver only, and not while a site's form is open.
const pinMenuOf = ({ editPin, askDeletePin }: PinsBoard, siteForm: boolean) =>
  siteForm ? null : editPin && askDeletePin && { onEdit: editPin, onAskDelete: askDeletePin };

// « Partager » in a pin's menu opens its sheet; while a site's form is open it only asks to finish it, as a tap does.
const pinShareOf = (board: PinsBoard, siteForm: boolean) =>
  siteForm ? board.askToFinish : board.sharePin;

export function MapScreen(props: MapScreenProps) {
  const { board, lakes, link, view, onViewChange } = props;
  useAddressBar(view, board.linkedPinId);
  useScreenTitle(text.map.title);
  const retry = board.load.status === "failed" ? board.retry : null;
  const place = sheetPlace(board.panel, useWideScreen());
  const onMap = useSitesOnMap(board, props.sites, props.signedIn, lakes);
  useMapChoice(props.choice, props.onChosen, onMap.mapProps.onMarkerSelect);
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
          {text.map.title}
        </h2>
        <MapView
          markers={board.markers}
          focus={onMap.focus}
          onFocused={onMap.focused}
          follow={onMap.follow}
          onPlaceStart={onMap.formOpen ? null : board.placeStart}
          pinMenu={pinMenuOf(board, onMap.formOpen)}
          onPinShare={pinShareOf(board, onMap.formOpen)}
          filters={<PinTypeFilter {...board.filter} />}
          notice={(board.notice || retry) && <PinsNotice notice={board.notice} onRetry={retry} />}
          footCard={place.footCard ?? onMap.footCard}
          card={place.mapCard ?? onMap.card}
          {...onMap.mapProps}
          onMeasureStart={onMap.onMeasureStart}
          measureFrom={board.measureFrom}
          onMeasuredFrom={board.measured}
          lakes={lakes}
          initialCamera={start.camera}
          initialLayer={start.layer}
          savedLayer={props.savedLayer}
          onViewChange={onViewChange}
        />
      </div>
      <ShareAnnouncement status={board.shareStatus} />
      <PinsPanel {...board.panel} sheet={place.panelSheet} other={onMap.panel} />
    </div>
  );
}
