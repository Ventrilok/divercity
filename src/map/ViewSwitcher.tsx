import { text } from "../i18n/text";
import { LAYERS, type MapLayer } from "../lib/map-link";
import "./view-switcher.css";

type ViewSwitcherProps = {
  view: MapLayer;
  onChange: (view: MapLayer) => void;
};

/** The « Couches » button of a narrow map opens the choices by this id. */
export const VIEW_CHOICES_ID = "map-views";

/**
 * A row of pills over a wide map. Over a narrow one the row hides and « Couches » opens the same choices
 * beside it, as a popover: one group of radios either way.
 */
export function ViewSwitcher({ view, onChange }: ViewSwitcherProps) {
  return (
    <fieldset id={VIEW_CHOICES_ID} className="view-switcher" popover="auto">
      <legend className="visually-hidden">{text.views.legend}</legend>
      {LAYERS.map((name) => (
        <label key={name}>
          <input type="radio" name="view" checked={view === name} onChange={() => onChange(name)} />
          <span>{text.views[name]}</span>
        </label>
      ))}
    </fieldset>
  );
}
