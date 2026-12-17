import { text } from "../i18n/text";
import { Icon } from "../ui/Icon";
import { MapControlSlot } from "./MapControlSlot";
import { VIEW_CHOICES_ID } from "./ViewSwitcher";

/** In the tools column of a narrow map, where the row of view pills does not fit. */
export function LayersButton() {
  return (
    <MapControlSlot>
      <button
        type="button"
        className="layers-button"
        aria-label={text.views.layers}
        title={text.views.layers}
        popoverTarget={VIEW_CHOICES_ID}
      >
        <Icon name="map" />
      </button>
    </MapControlSlot>
  );
}
