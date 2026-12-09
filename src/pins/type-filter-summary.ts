import type { PinType } from "../data/pin-row";
import { fr } from "../i18n/fr";
import { PIN_TYPE_LABELS, PIN_TYPES } from "./pin-types";

/** What the « Type » button says is shown: every type, none, the only one, or how many. */
export function typeFilterSummary(types: ReadonlySet<PinType>): string {
  if (types.size === PIN_TYPES.length) return fr.filters.all;
  const [only] = types;
  if (only === undefined) return fr.filters.none;
  return types.size === 1 ? PIN_TYPE_LABELS[only] : fr.filters.some(types.size);
}
