import { useState, type KeyboardEvent } from "react";
import { pickOptions, type PickOption, type PickOptions } from "../lib/pick-options";

/** What is typed in the field, what the open list offers for it, and the option the arrows are on. */
export function usePickList(
  list: PickOptions,
  value: string | undefined,
  onPick: (value: string) => void,
) {
  // `null` until the diver types: the field then shows the option chosen.
  const [typed, setTyped] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const all = pickOptions(list, "");
  const offered = open ? pickOptions(list, typed ?? "") : [];
  const end = offered.length - 1;

  const show = () => {
    if (open) return;
    setActive(all.findIndex((option) => option.value === value));
    setOpen(true);
  };
  const type = (text: string) => {
    setTyped(text);
    setOpen(true);
    // Enter takes the best match, never the option that is always there.
    const [best] = pickOptions(list, text);
    setActive(text.trim() !== "" && best && best !== list.last ? 0 : -1);
  };
  /** Text typed without choosing goes: the option chosen before shows again. */
  const close = () => {
    setTyped(null);
    setOpen(false);
  };
  const choose = (option: PickOption | undefined) => {
    if (!option) return;
    close();
    onPick(option.value);
  };
  const keys: Partial<Record<string, () => void>> = {
    ArrowDown: () => (open ? setActive(active < end ? active + 1 : 0) : show()),
    ArrowUp: () => (open ? setActive(active > 0 ? active - 1 : end) : show()),
    // Never saves the form around the field.
    Enter: () => (open ? choose(offered[active]) : show()),
    ...(open && { Escape: close }),
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const act = keys[event.key];
    if (!act) return;
    event.preventDefault();
    event.stopPropagation();
    act();
  };
  const shown = typed ?? all.find((option) => option.value === value)?.name ?? "";
  return { shown, open, offered, active, show, type, close, choose, onKeyDown };
}
