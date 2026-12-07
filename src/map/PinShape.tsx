import { PIN_ICON_COLOR, PIN_ICON_PATHS, pinOutline, type PinIcon } from "../lib/pin-look";

type PinShapeProps = { color: string; icon: PinIcon; selected?: boolean };

/** The drop of a pin: its tip is the bottom-centre of the 26 x 34 box, so that point is the position. */
export function PinShape({ color, icon, selected = false }: PinShapeProps) {
  const outline = pinOutline(color, selected);
  return (
    <svg className="pin-marker-shape" viewBox="0 0 26 34" aria-hidden="true">
      <path
        d="M13 34C13 34 2 20 2 13A11 11 0 0 1 24 13C24 20 13 34 13 34Z"
        // Colours are CSS variables: a style property reads them, an SVG attribute would not.
        style={{ fill: color, stroke: outline.color }}
        strokeWidth={outline.widthPx}
        strokeLinejoin="round"
      />
      <path
        d={PIN_ICON_PATHS[icon]}
        transform="translate(7 7)"
        style={{ fill: PIN_ICON_COLOR }}
        fillRule="evenodd"
      />
    </svg>
  );
}
