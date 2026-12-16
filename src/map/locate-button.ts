import type { IControl } from "maplibre-gl";

/**
 * The position button, in the look of MapLibre's controls. MapLibre's own geolocate control greys itself
 * when the browser already refuses the position, and then nobody can learn why: this one always answers.
 * While a search runs it shows MapLibre's own waiting look, and a second press does nothing.
 */
export function createLocateButton(
  label: string,
  onPress: () => void,
): { control: IControl; setSearching: (searching: boolean) => void } {
  const container = document.createElement("div");
  container.className = "maplibregl-ctrl maplibregl-ctrl-group";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "maplibregl-ctrl-geolocate";
  button.title = label;
  button.setAttribute("aria-label", label);
  const icon = document.createElement("span");
  icon.className = "maplibregl-ctrl-icon";
  icon.setAttribute("aria-hidden", "true");
  button.append(icon);
  button.addEventListener("click", () => {
    if (!button.hasAttribute("aria-busy")) onPress();
  });
  container.append(button);
  return {
    control: {
      onAdd: () => container,
      onRemove: () => container.remove(),
    },
    setSearching: (searching) => {
      button.classList.toggle("maplibregl-ctrl-geolocate-waiting", searching);
      if (searching) button.setAttribute("aria-busy", "true");
      else button.removeAttribute("aria-busy");
    },
  };
}
