import { useSyncExternalStore } from "react";
import type { CoordinateFormat } from "../lib/position-format";

// The diver's choice lives with the account, never on the device: signed out, everyone reads WGS 84 decimal.
let format: CoordinateFormat = "wgs84";

const listeners = new Set<() => void>();

export function setCoordinateFormat(next: CoordinateFormat): void {
  format = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const currentFormat = () => format;

/** How positions are shown now; draws again when the diver chooses another format. */
export function useCoordinateFormat(): CoordinateFormat {
  return useSyncExternalStore(subscribe, currentFormat, currentFormat);
}
