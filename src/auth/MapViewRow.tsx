import { useState } from "react";
import { savePreference } from "../data/session";
import { text } from "../i18n/text";
import { LAYERS, shownLayer, type MapLayer } from "../lib/map-link";
import { ChoiceRow } from "../ui/ChoiceRow";

type MapViewRowProps = {
  saved: MapLayer | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

// Applies at once and goes with the account, like the language. Switching view on the map never changes it.
export function MapViewRow({ saved, open, onOpenChange }: MapViewRowProps) {
  const [chosen, setChosen] = useState(shownLayer(null, null, saved));
  const options = LAYERS.map((name) => ({ value: name, label: text.views[name] }));
  return (
    <ChoiceRow
      id="map-view"
      label={text.account.mapView}
      options={options}
      value={chosen}
      open={open}
      onOpenChange={onOpenChange}
      onChoose={(next) => {
        setChosen(next);
        void savePreference({ map_view: next });
      }}
    />
  );
}
