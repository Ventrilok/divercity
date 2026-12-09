import type { ReactNode } from "react";
import { fr } from "../i18n/fr";
import { Icon } from "../ui/Icon";
import type { MapViewName } from "./style";
import { ViewSwitcher } from "./ViewSwitcher";
import "./overlays.css";

type Props = {
  filters: ReactNode;
  layer: MapViewName;
  onLayerChange: (layer: MapViewName) => void;
};

/** The site over a narrow map, where the side menu that names it is gone; the filters; the view choices. */
export function MapTopLeft({ filters, layer, onLayerChange }: Props) {
  return (
    <div className="map-top-left">
      <p className="map-site">
        <span className="map-site-icon">
          <Icon name="place" />
        </span>
        {fr.site.name}
      </p>
      {filters}
      <ViewSwitcher view={layer} onChange={onLayerChange} />
    </div>
  );
}
