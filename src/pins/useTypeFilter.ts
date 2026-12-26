import { useState } from "react";
import type { Pin, PinType } from "../data/pin-row";
import { PIN_TYPES } from "./pin-types";
import type { PinTypeFilterProps } from "./PinTypeFilter";
import { visiblePins } from "./visible-pins";

/** The types to show, on the map and on the pins page, and the pins they leave. */
export function useTypeFilter(pins: readonly Pin[]) {
  const [types, setTypes] = useState<ReadonlySet<PinType>>(() => new Set(PIN_TYPES));
  const filter: PinTypeFilterProps = { types, allPins: pins, onChange: setTypes };
  return { shown: visiblePins(pins, types), filter };
}
