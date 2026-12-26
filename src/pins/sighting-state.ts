import type { Pin } from "../data/pin-row";
import type { Sighting } from "../data/sightings-repository";
import type { WriteFailure } from "../data/write-result";
import { writeChanged } from "./deletion-state";
import type { Notice, PanelState } from "./panel-state";

const NOTICE_OF_FAILURE: Partial<Record<WriteFailure, Notice>> = {
  limited: "sightingsLimited",
  "signed-out": "sightingSignedOut",
};

/**
 * « Je l'ai vue » or « Retirer » was refused. Pressed on a card on the map while a form is open, it is said too: the
 * form stays as it is. For a pin deleted meanwhile, `pins` is the list read again, or null when it cannot be read.
 */
export function sightingRefused(
  state: PanelState,
  failure: WriteFailure,
  pins: readonly Pin[] | null,
): PanelState {
  // The sighting names a pin that no longer lives.
  if (failure === "in-use") return { ...writeChanged(state, pins), notice: "missing" };
  return { ...state, notice: NOTICE_OF_FAILURE[failure] ?? "failed" };
}

/** Whether the diver's own sighting came after the pin's count last started again: before, it was of another pin. */
export function stillCounts(seenAt: string, sighting: Sighting | undefined): boolean {
  return !sighting || Date.parse(seenAt) > Date.parse(sighting.since);
}
