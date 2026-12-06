import { NEW_PIN_COLOR } from "../lib/pin-look";
import { PinShape } from "./PinShape";

/** The pin fixed at the centre of the map: the diver slides the map until its tip is where the pin goes. */
export function PlacementPin() {
  return (
    <span className="placement-pin" aria-hidden="true">
      <PinShape color={NEW_PIN_COLOR} icon="plus" />
    </span>
  );
}
