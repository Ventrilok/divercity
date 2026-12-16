import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Map as MapLibreMap,
  NavigationControl,
  ScaleControl,
  type MapMouseEvent,
  type MapRef,
} from "react-map-gl/maplibre";
import { fr } from "../i18n/fr";
import type { Wgs84 } from "../lib/coords";
import type { LakeTiles } from "../lib/lake-tiles";
import type { LinkedView, MapCamera, MapLayer } from "../lib/map-link";
import "./map.css";
import "./tools.css";
import "./setup";
import { registerLakes } from "./lake-depth";
import { pressTolerance } from "./press-tolerance";
import { AnchoredCard, type MapCard } from "./AnchoredCard";
import { LocateControl } from "./LocateControl";
import { MapMarkers, type MapMarker } from "./MapMarkers";
import { MapMenu } from "./MapMenu";
import { MenuPoint } from "./MenuPoint";
import { MapOverlays } from "./MapOverlays";
import { MAX_ZOOM } from "../lib/zoom";
import { MIN_ZOOM } from "./site";
import { type MapFocus } from "./useMapFocus";
import { useMapWiring } from "./useMapWiring";
import { type MapPlace } from "./usePlacement";
import { useNamesShown } from "./useNamesShown";
import type { PinMenu } from "./usePointItems";
import { useReportedView } from "./useReportedView";

type MapViewProps = {
  markers: readonly MapMarker[];
  focus: MapFocus | null;
  /** The map has moved to the focus request: the owner clears it. */
  onFocused: () => void;
  onMarkerSelect: (id: string) => void;
  placing: boolean;
  /** `null` for a visitor, who cannot place a pin. */
  onPlace: ((place: MapPlace) => void) | null;
  /** `null` for a visitor. The menu of a long press or right click offers to start a placement there. */
  onPlaceStart: ((point: Wgs84) => void) | null;
  /** `null` for a visitor. What « Modifier » and « Supprimer » do in the menu of a pin. */
  pinMenu: PinMenu | null;
  /** « Partager » in the menu of a pin, for everyone. */
  onPinShare: (id: string) => void;
  onPlacingCancel: () => void;
  /** Called on a tap on the map that is not ignored (not while placing), so the owner can deselect a pin. */
  onMapTap: () => void;
  /** Called when the diver starts measuring, so the owner can clear the map of what covers it. */
  onMeasureStart: () => void;
  /** A button for the tools stack, below the measure button; the owner decides when it shows. */
  addButton?: ReactNode;
  /** Top left of the map, above the view choices. */
  filters: ReactNode;
  /** A notice for the diver, at the foot of the map in place of the depth until the next touch of the map. */
  notice: ReactNode;
  /** A card at the foot of the map, in place of the depth; it gives way to a notice, a placement and a measure. */
  footCard: ReactNode;
  /** A card held at its point, such as the chosen pin's sheet; it gives way to a placement. */
  card: MapCard | null;
  /** The view a link named, or `null` for the default view of the site. */
  initialCamera: MapCamera | null;
  initialLayer: MapLayer;
  /** The lakes drawn, each with its own tiles; the basemap alone until they are known. */
  lakes: readonly LakeTiles[];
  /** Called after each move and each basemap change. */
  onViewChange: (view: LinkedView) => void;
};

const MAP_OPTIONS = {
  minZoom: MIN_ZOOM,
  maxZoom: MAX_ZOOM,
  locale: fr.mapLibre,
  attributionControl: { compact: false },
  style: { position: "absolute", inset: 0 },
} as const;

const pointOf = (event: MapMouseEvent) => ({ lat: event.lngLat.lat, lon: event.lngLat.lng });

export function MapView(props: MapViewProps) {
  const { markers, placing, onMeasureStart, onPlacingCancel } = props;
  const mapRef = useRef<MapRef>(null);
  const [ready, setReady] = useState(false);
  const namesShown = useNamesShown(mapRef);
  const { layer, setLayer, mapProps } = useReportedView(props);
  useEffect(() => registerLakes(props.lakes, window.location.origin), [props.lakes]);
  const { measure, reading, readAt, centreReading, placeAtCentre, pointMenu, onSelect, onClick } =
    useMapWiring(mapRef, props, layer, ready);
  const { menu } = pointMenu;

  return (
    <MapLibreMap
      ref={mapRef}
      {...mapProps}
      {...MAP_OPTIONS}
      clickTolerance={pressTolerance(window.matchMedia("(pointer: coarse)").matches)}
      {...pointMenu.mapProps}
      onMouseMove={(event) => readAt(pointOf(event), false)}
      onClick={onClick}
      onLoad={() => setReady(true)}
      // A double-click while measuring would zoom instead of marking a point.
      doubleClickZoom={!measure.active}
    >
      <NavigationControl position="top-right" />
      <ScaleControl position="bottom-left" unit="metric" maxWidth={70} />
      <LocateControl />
      <MapMarkers markers={markers} onSelect={onSelect} namesShown={namesShown} />
      {menu.point && <MenuPoint point={menu.point} />}
      {props.card && !placing && <AnchoredCard key={props.card.id} card={props.card} />}
      <MapOverlays
        layer={layer}
        onLayerChange={setLayer}
        placing={placing}
        measure={measure}
        onMeasureStart={onMeasureStart}
        addButton={props.addButton}
        filters={props.filters}
        notice={props.notice}
        footCard={props.footCard}
        reading={reading}
        centreReading={centreReading}
        onPlaceAtCentre={placeAtCentre}
        onPlacingCancel={onPlacingCancel}
        shareStatus={pointMenu.shareStatus}
      />
      {menu.request && (
        <MapMenu at={menu.request.at} items={menu.items} label={menu.label} onClose={menu.close} />
      )}
    </MapLibreMap>
  );
}
