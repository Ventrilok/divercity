import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Map as MapLibreMap, type MapMouseEvent, type MapRef } from "react-map-gl/maplibre";
import { text } from "../i18n/text";
import type { Wgs84 } from "../lib/coords";
import type { LakeTiles } from "../lib/lake-tiles";
import type { LinkedView, MapCamera, MapLayer } from "../lib/map-link";
import "./map.css";
import "./tools.css";
import "./setup";
import { registerLakes } from "./lake-depth";
import { pressTolerance } from "./press-tolerance";
import { AnchoredCard, type MapCard } from "./AnchoredCard";
import { GroupMarkers } from "./GroupMarkers";
import { MapControls } from "./MapControls";
import { MapMarkers, type MapMarker } from "./MapMarkers";
import { MapMenu } from "./MapMenu";
import { MenuPoint } from "./MenuPoint";
import { MapOverlays } from "./MapOverlays";
import { MAX_ZOOM } from "../lib/zoom";
import { MIN_ZOOM } from "./site";
import type { MapSite } from "./SiteMarkers";
import type { MapFollow } from "./useCentreReading";
import { type MapFocus } from "./useMapFocus";
import { useMapWiring } from "./useMapWiring";
import { usePinGroups, type FarView } from "./usePinGroups";
import type { PinMenu } from "./usePointItems";
import { useReportedView } from "./useReportedView";
import type { ShownPlace } from "./useShownPlace";

type MapViewProps = {
  markers: readonly MapMarker[];
  focus: MapFocus | null;
  /** The map has moved to the focus request: the owner clears it. */
  onFocused: () => void;
  /** The chosen pin or site: the map stays still around it, and slides only to keep it in sight. */
  shown: ShownPlace | null;
  /** Closes the chosen pin or site on Escape; `null` with none, or while a form is open. */
  onEscape: (() => void) | null;
  onMarkerSelect: (id: string) => void;
  /**
   * When set, a mark is fixed at the centre of the map and the point under it follows the map: a drag, a zoom or the
   * arrow keys move it, and a tap brings the tapped point under the mark. Pins, sites and the measure wait meanwhile.
   */
  follow: MapFollow | null;
  /** `null` for a visitor. The menu of a long press or right click offers to add a pin there. */
  onPlaceStart: ((point: Wgs84) => void) | null;
  /** `null` for a visitor. What « Modifier », on a pin's card too, and « Supprimer » do in the menu of a pin. */
  pinMenu: PinMenu | null;
  /** « Partager » in the menu of a pin, for everyone. */
  onPinShare: (id: string) => void;
  /** The sites' labels, held at their entry points, or grouped in the far view; `null` in the near view. */
  siteMarkers: (far: FarView | null, onShare: (site: MapSite) => void) => ReactNode;
  /** Called on a tap on the map that is not ignored (not while a point follows it), so the owner can deselect a pin. */
  onMapTap: () => void;
  /** Called when the diver starts measuring, so the owner can clear the map of what covers it. */
  onMeasureStart: () => void;
  /** A point to measure from, such as a pin's from its sheet: the map starts the measure once, as from the menu. */
  measureFrom: Wgs84 | null;
  /** The measure asked by `measureFrom` has started: the owner clears the request. */
  onMeasuredFrom: () => void;
  /** A button for the tools stack, below the measure button; the owner decides when it shows. */
  addButton?: ReactNode;
  /** Top left of the map, above the view choices. */
  filters: ReactNode;
  /** A notice for the diver, at the foot of the map in place of the depth until the next touch of the map. */
  notice: ReactNode;
  /** A card at the foot of the map, in place of the depth; it gives way to a notice, a measure and a moving point. */
  footCard: ReactNode;
  /** A card held at its point, such as the chosen pin's short card; it gives way while a point follows the map. */
  card: MapCard | null;
  /** The view a link named, or `null` for the default view of the site. */
  initialCamera: MapCamera | null;
  initialLayer: MapLayer | null;
  /** The view saved with the diver's account, shown when neither the link nor the diver names one. */
  savedLayer: MapLayer | null;
  /** The lakes drawn, each with its own tiles; the basemap alone until they are known. */
  lakes: readonly LakeTiles[];
  /** Called after each move and each basemap change. */
  onViewChange: (view: LinkedView) => void;
};

// Read when the map is made: MapLibre's own tooltips follow a new language at the next page load.
const mapOptions = () =>
  ({
    minZoom: MIN_ZOOM,
    maxZoom: MAX_ZOOM,
    // Always seen from above. Left on, the tilt gesture would still take two fingers sliding together, and the map would
    // not follow them.
    maxPitch: 0,
    touchPitch: false,
    locale: text.mapLibre,
    attributionControl: { compact: false },
    style: { position: "absolute", inset: 0 },
  }) as const;

const pointOf = (event: MapMouseEvent) => ({ lat: event.lngLat.lat, lon: event.lngLat.lng });

export function MapView(props: MapViewProps) {
  const { markers, follow, onMeasureStart } = props;
  const mapRef = useRef<MapRef>(null);
  const [ready, setReady] = useState(false);
  const { layer, setLayer, mapProps } = useReportedView(props);
  const startZoom = mapProps.initialViewState.zoom;
  const { singles, namesShown, ...pins } = usePinGroups(mapRef, markers, startZoom);
  useEffect(() => registerLakes(props.lakes, window.location.origin), [props.lakes]);
  const wired = useMapWiring(mapRef, props, layer, ready);
  const { measure, reading, readAt, pointMenu, markerActions, onClick } = wired;
  const { menu } = pointMenu;
  const placing = follow !== null;

  return (
    <MapLibreMap
      ref={mapRef}
      {...mapProps}
      {...mapOptions()}
      clickTolerance={pressTolerance(window.matchMedia("(pointer: coarse)").matches)}
      {...pointMenu.mapProps}
      onMouseMove={(event) => readAt(pointOf(event), false)}
      onClick={onClick}
      onZoomEnd={pins.onZoomEnd}
      onLoad={() => setReady(true)}
      // A double-click while measuring would zoom instead of marking a point.
      doubleClickZoom={!measure.active}
    >
      <MapControls />
      {props.siteMarkers(pins.far, pointMenu.shareSite)}
      <MapMarkers markers={singles} namesShown={namesShown} {...markerActions} />
      <GroupMarkers groups={pins.groups} inert={placing} />
      {menu.point && <MenuPoint point={menu.point} />}
      {props.card && !placing && <AnchoredCard key={props.card.id} card={props.card} />}
      <MapOverlays
        layer={layer}
        onLayerChange={setLayer}
        follow={follow}
        measure={measure}
        onMeasureStart={onMeasureStart}
        addButton={props.addButton}
        filters={props.filters}
        notice={props.notice}
        footCard={props.footCard}
        reading={reading}
        shareStatus={pointMenu.shareStatus}
      />
      {menu.request && (
        <MapMenu at={menu.request.at} items={menu.items} label={menu.label} onClose={menu.close} />
      )}
    </MapLibreMap>
  );
}
