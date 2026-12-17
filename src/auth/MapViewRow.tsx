import { useState } from "react";
import { saveMapView, type Account } from "../data/session";
import { text } from "../i18n/text";
import { LAYERS, shownLayer } from "../lib/map-link";
import { ProfileRow } from "../ui/ProfileRow";

// Applies at once and goes with the account, like the language. Switching view on the map never changes it.
export function MapViewRow({ account }: { account: Account }) {
  const [chosen, setChosen] = useState(shownLayer(null, null, account.mapView));
  return (
    <ProfileRow label={text.account.mapView} htmlFor="account-map-view">
      <select
        id="account-map-view"
        value={chosen}
        onChange={(event) => {
          const next = LAYERS.find((name) => name === event.target.value);
          if (!next) return;
          setChosen(next);
          void saveMapView(next);
        }}
      >
        {LAYERS.map((name) => (
          <option key={name} value={name}>
            {text.views[name]}
          </option>
        ))}
      </select>
    </ProfileRow>
  );
}
