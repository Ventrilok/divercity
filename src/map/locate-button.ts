import type { IControl } from "maplibre-gl";

/**
 * The position button, in the look of MapLibre's controls. MapLibre's own geolocate control greys itself
 * when the browser already refuses the position, and then nobody can learn why: this one always answers.
 */
export function createLocateButton(label: string, onPress: () => void): IControl {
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
  button.addEventListener("click", onPress);
  container.append(button);
  return {
    onAdd: () => container,
    onRemove: () => container.remove(),
  };
}
