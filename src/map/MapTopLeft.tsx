import type { ReactNode } from "react";
import type { MapLayer } from "../lib/map-link";
import { ViewSwitcher } from "./ViewSwitcher";
import "./overlays.css";

type Props = {
  filters: ReactNode;
  layer: MapLayer;
  onLayerChange: (layer: MapLayer) => void;
};

/** The filters and the view choices. */
export function MapTopLeft({ filters, layer, onLayerChange }: Props) {
  return (
    <div className="map-top-left">
      {filters}
      <ViewSwitcher view={layer} onChange={onLayerChange} />
    </div>
  );
}
