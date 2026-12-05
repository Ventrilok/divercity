import { useEffect, useRef } from "react";
import type { Pin } from "../data/pin-row";
import { formatDepthM } from "../lib/format";
import { PIN_COLORS, PIN_TYPE_LABELS } from "./pin-types";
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
            <span className="pin-dot" style={{ background: PIN_COLORS[pin.type] }} />
            <span className="pin-item-text">
              <span className="pin-item-name">{pin.name}</span>
              <span className="pin-item-detail">
                {PIN_TYPE_LABELS[pin.type]}
                {pin.depthM !== null && ` · ${formatDepthM(pin.depthM)}`}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
