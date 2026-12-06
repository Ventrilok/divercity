import { PinShape } from "./PinShape";

/** The pin fixed at the centre of the map: the diver slides the map until its tip is where the pin goes.
 * Amber, not the navy of the saved pins: navy vanishes on the dark lake. */
export function PlacementPin() {
  return (
    <span className="placement-pin" aria-hidden="true">
      <PinShape color="#f5a300" />
    </span>
  );
}
