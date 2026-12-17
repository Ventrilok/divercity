import type { ReactNode } from "react";
import { text } from "../i18n/text";
import { Icon } from "../ui/Icon";
import type { MapLayer } from "../lib/map-link";
import { ViewSwitcher } from "./ViewSwitcher";
import "./overlays.css";

type Props = {
  filters: ReactNode;
  layer: MapLayer;
  onLayerChange: (layer: MapLayer) => void;
};

/** The site over a narrow map, where the side menu that names it is gone; the filters; the view choices. */
export function MapTopLeft({ filters, layer, onLayerChange }: Props) {
  return (
    <div className="map-top-left">
      <p className="map-site">
        <span className="map-site-icon">
          <Icon name="place" />
        </span>
        {text.map.title}
      </p>
      {filters}
      <ViewSwitcher view={layer} onChange={onLayerChange} />
    </div>
  );
}
