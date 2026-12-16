import type { Pin } from "../data/pin-row";
import type { PinsLoad } from "./usePins";

/** The loaded list with a pin just written, in place of its former version. A list never read stays as it is. */
export function withPin(load: PinsLoad, pin: Pin): PinsLoad {
  if (load.status !== "loaded") return load;
  return { status: "loaded", pins: [...load.pins.filter(({ id }) => id !== pin.id), pin] };
}
