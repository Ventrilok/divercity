import type { PinType } from "../data/pin-row";
import { PIN_ICON_COLOR, PIN_ICON_PATHS } from "../lib/pin-look";
import { PIN_COLORS, PIN_ICONS } from "./pin-types";

/** The type of a pin as a small round badge: its colour and its icon. */
export function PinBadge({ type }: { type: PinType }) {
  return (
    <span className="pin-badge" style={{ background: PIN_COLORS[type] }} aria-hidden="true">
      <svg viewBox="0 0 12 12" width="14" height="14">
        <path
          d={PIN_ICON_PATHS[PIN_ICONS[type]]}
          style={{ fill: PIN_ICON_COLOR }}
          fillRule="evenodd"
        />
      </svg>
    </span>
  );
}
