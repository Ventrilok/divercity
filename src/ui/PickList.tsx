import { useEffect, useId, useLayoutEffect, useRef } from "react";
import { text } from "../i18n/text";
import type { PickOption, PickOptions } from "../lib/pick-options";
import { usePickList } from "./usePickList";
import "./pick-list.css";

type Props = {
  label: string;
  list: PickOptions;
  /** `undefined` while nothing is chosen: the field then shows `placeholder`. */
  value: string | undefined;
  onPick: (value: string) => void;
  placeholder?: string;
  /** Why the form cannot be sent with this choice; it then sends nothing. */
  problem?: string;
  invalid?: boolean;
  describedBy?: string;
  className: string;
};

/** A list to choose from, which what the diver types makes shorter. Only an option of the list can be chosen. */
export function PickList(props: Props) {
  const { label, list, value, onPick, placeholder, problem = "", className } = props;
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const pick = usePickList(list, value, onPick);
  useLayoutEffect(() => field.current?.setCustomValidity(problem), [problem]);
  const open = () => {
    // Selected whole, the name gives way to what the diver types.
    field.current?.select();
    pick.show();
  };
  const choose = (option: PickOption) => {
    pick.choose(option);
    // The on-screen keyboard would stay over the page.
    if (window.matchMedia("(pointer: coarse)").matches) field.current?.blur();
  };
  return (
    <div className={`pick-list ${className}`}>
      <label htmlFor={id} className="pin-label">
        {label}
      </label>
      <div className="pick-list-box">
        <input
          ref={field}
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          aria-autocomplete="list"
          aria-expanded={pick.offered.length > 0}
          aria-controls={`${id}-list`}
          aria-activedescendant={pick.offered[pick.active] && `${id}-${pick.active}`}
          aria-invalid={props.invalid}
          aria-describedby={props.describedBy}
          value={pick.shown}
          onChange={(event) => pick.type(event.target.value)}
          onClick={open}
          onKeyDown={pick.onKeyDown}
          onBlur={pick.close}
        />
        {pick.open && <Offered id={id} label={label} value={value} pick={pick} onChoose={choose} />}
      </div>
    </div>
  );
}

type OfferedProps = {
  id: string;
  label: string;
  value: string | undefined;
  pick: ReturnType<typeof usePickList>;
  onChoose: (option: PickOption) => void;
};

function Offered({ id, label, value, pick, onChoose }: OfferedProps) {
  const { offered, active } = pick;
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const show = () => {
      box.current?.scrollIntoView({ block: "nearest" });
      // What the diver types comes first, where there is no room for both.
      document.getElementById(id)?.scrollIntoView({ block: "nearest" });
    };
    show();
    // The on-screen keyboard comes after the list, and takes its room.
    window.visualViewport?.addEventListener("resize", show);
    return () => window.visualViewport?.removeEventListener("resize", show);
  }, [id]);
  useEffect(() => {
    document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [id, active]);
  const nothing = offered.length === 0;
  return (
    // A press on the list leaves the keyboard in the field, so the list does not close before the choice.
    <div ref={box} className="pick-list-drop" onMouseDown={(event) => event.preventDefault()}>
      <ul id={`${id}-list`} role="listbox" aria-label={label} tabIndex={-1} hidden={nothing}>
        {offered.map((option, index) => (
          <li key={option.value} role="presentation">
            {option.group !== undefined && option.group !== offered[index - 1]?.group && (
              <span className="pick-list-group" aria-hidden="true">
                {option.group}
              </span>
            )}
            <div
              id={`${id}-${index}`}
              role="option"
              className="pick-list-option"
              aria-selected={option.value === value}
              data-shown={index === active}
              onClick={() => onChoose(option)}
            >
              {option.name}
            </div>
          </li>
        ))}
      </ul>
      <p role="status">{nothing && text.search.none}</p>
    </div>
  );
}
