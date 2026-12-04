import { fr } from "../i18n/fr";
import { MAP_VIEWS, type MapViewName } from "./style";

type ViewSwitcherProps = {
  view: MapViewName;
  onChange: (view: MapViewName) => void;
};

export function ViewSwitcher({ view, onChange }: ViewSwitcherProps) {
  return (
    <fieldset className="view-switcher">
      <legend className="visually-hidden">{fr.views.legend}</legend>
      {MAP_VIEWS.map((name) => (
        <label key={name}>
          <input type="radio" name="view" checked={view === name} onChange={() => onChange(name)} />
          <span>{fr.views[name]}</span>
        </label>
      ))}
    </fieldset>
  );
}
