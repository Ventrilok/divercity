import { useEffect, useMemo, useRef, useState } from "react";
import { text } from "../i18n/text";
import { mappedLakes } from "../lib/lake-tiles";
import type { LinkedView, MapLayer, MapLink } from "../lib/map-link";
import { useAddressBar } from "../links/useAddressBar";
import { MapView } from "../map/MapView";
import { PinsNotice } from "../pins/PinsNotice";
import { PinsPanel } from "../pins/PinsPanel";
import { PinTypeFilter } from "../pins/PinTypeFilter";
import { ShareAnnouncement } from "../pins/ShareStatus";
import type { PinsBoard } from "../pins/usePinsPanel";
import type { LakesState } from "../sites/useLakes";
import { useSitePanel } from "../sites/useSitePanel";
import type { SitesState } from "../sites/useSites";
import type { MapChoice } from "./pin-results";
import { sheetPlace } from "./sheet-place";
import { useScreenTitle } from "./useScreenTitle";
import { useMapChoice } from "./useSearch";
import { useSitesOnMap } from "./useSitesOnMap";
import { useWideScreen } from "./useWideScreen";

type MapScreenProps = {
  board: PinsBoard;
  lakes: LakesState;
  sites: SitesState;
  /** The site chosen on the map, kept while another screen is open; on arrival, the one the link names. */
  chosenSiteId: string | null;
  onSiteChosen: (id: string | null) => void;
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
const pinMenuOf = ({ editPin, askDeletePin }: PinsBoard, formOpen: boolean) =>
  !formOpen && editPin && askDeletePin ? { onEdit: editPin, onAskDelete: askDeletePin } : null;

// « Partager » in a pin's menu opens its card; while a site's form is open it only asks to finish it, as a tap does.
const pinShareOf = (board: PinsBoard, formOpen: boolean) =>
  formOpen ? board.askToFinish : board.sharePin;

/** The site's panel, opened on the site chosen before, unless a pin has been since. */
function useChosenSite(props: MapScreenProps) {
  const { board, sites, lakes, chosenSiteId, onSiteChosen, view } = props;
  const panel = useSitePanel(sites, lakes, board.linkedPinId === null ? chosenSiteId : null);
  const siteId = panel.site?.id ?? null;
  useEffect(() => onSiteChosen(siteId), [siteId, onSiteChosen]);
  useAddressBar(view, board.linkedPinId, siteId);
  return panel;
}

export function MapScreen(props: MapScreenProps) {
  const { board, lakes, link, view, onViewChange } = props;
  useScreenTitle(text.map.title);
  const retry = board.load.status === "failed" ? board.retry : null;
  const wide = useWideScreen();
  const onMap = useSitesOnMap(board, useChosenSite(props), props.signedIn, lakes.lakes);
  const place = sheetPlace(board.panel, wide, onMap.chooseSite);
  // A new list at each render would make the map recompute its style.
  const drawnLakes = useMemo(() => mappedLakes(lakes.lakes), [lakes.lakes]);
  const heading = useRef<HTMLHeadingElement>(null);
  useMapChoice(props, board, onMap, heading);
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
    <div className="app-body" data-panel={wide ? "beside" : "below"}>
      <div className="map-area">
        <h2 ref={heading} tabIndex={-1} className="visually-hidden">
          {text.map.title}
        </h2>
        <MapView
          markers={board.markers}
          focus={onMap.focus}
          onFocused={onMap.focused}
          onEscape={place.onClose ?? onMap.onClose}
          onPlaceStart={onMap.formOpen ? null : board.placeStart}
          pinMenu={pinMenuOf(board, onMap.formOpen)}
          onPinShare={pinShareOf(board, onMap.formOpen)}
          filters={<PinTypeFilter {...board.filter} />}
          notice={(board.notice || retry) && <PinsNotice notice={board.notice} onRetry={retry} />}
          footCard={place.footCard ?? onMap.footCard}
          card={place.mapCard ?? onMap.card}
          {...onMap.mapProps}
          measureFrom={board.measureFrom}
          onMeasuredFrom={board.measured}
          lakes={drawnLakes}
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
