import { useRef, useState, type KeyboardEvent } from "react";
import type { PinType } from "../data/pin-row";
import { text } from "../i18n/text";
import { PIN_TYPES } from "./pin-types";
import { keyMove } from "./type-keys";

const LABELS = PIN_TYPES.map((type) => text.pinTypes[type]);
const OPENING_KEYS = ["ArrowDown", "ArrowUp", "Enter", " "];

/** The open state of the type list, the type it shows, and whether the form was stopped for want of a type. */
export function useTypeList(value: PinType | "", onChange: (type: PinType) => void) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(0);
  const [missing, setMissing] = useState(false);
  const field = useRef<HTMLButtonElement>(null);

  function show() {
    setShown(
      Math.max(
        0,
        PIN_TYPES.findIndex((type) => type === value),
      ),
    );
    setOpen(true);
  }

  function choose(type: PinType) {
    onChange(type);
    setMissing(false);
    setOpen(false);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (!open) {
      if (OPENING_KEYS.includes(event.key)) {
        event.preventDefault();
        show();
      }
      return;
    }
    const move = keyMove(event.key, shown, LABELS);
    if (move === null) return;
    // Escape closes the list, not the form around it; Tab still moves on.
    if (event.key !== "Tab") event.preventDefault();
    event.stopPropagation();
    if (move.kind === "show") setShown(move.index);
    else if (move.kind === "choose") choose(PIN_TYPES[shown] ?? "other");
    else setOpen(false);
  }

  function onMissing() {
    setMissing(true);
    field.current?.focus();
  }

  return { open, setOpen, shown, setShown, missing, field, show, choose, onKeyDown, onMissing };
}
