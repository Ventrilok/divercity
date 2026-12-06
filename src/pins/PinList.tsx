import { useEffect, useRef } from "react";
import type { Pin } from "../data/pin-row";
import { PinBadge } from "./PinBadge";
import { PIN_TYPE_LABELS } from "./pin-types";
import { depthText } from "./PinSheetFacts";
import "./pin-list.css";

type Props = {
  pins: readonly Pin[];
  lastPinId: string | null;
  onSelect: (pin: Pin) => void;
  onLastPinFocused: () => void;
};

export function PinList({ pins, lastPinId, onSelect, onLastPinFocused }: Props) {
  const lastItem = useRef<HTMLButtonElement>(null);

  // Coming back from a sheet, the keyboard lands where the diver left, once.
  useEffect(() => {
    if (lastPinId === null) return;
    lastItem.current?.focus();
    onLastPinFocused();
  }, [lastPinId, onLastPinFocused]);

  return (
    <ul className="pin-list">
      {pins.map((pin) => (
        <li key={pin.id}>
          <button
            type="button"
            className="pin-item"
            ref={pin.id === lastPinId ? lastItem : undefined}
            onClick={() => onSelect(pin)}
          >
            <PinBadge type={pin.type} />
            <span className="pin-item-text">
              <span className="pin-item-name">{pin.name}</span>
              <span className="pin-item-detail">{PIN_TYPE_LABELS[pin.type]}</span>
            </span>
            {pin.depthM !== null && <span className="pin-item-depth number">{depthText(pin)}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
