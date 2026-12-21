import { useId } from "react";
import type { PinType } from "../data/pin-row";
import { text } from "../i18n/text";
import { PinBadge } from "./PinBadge";
import { PIN_TYPES } from "./pin-types";
import "./type-field.css";
import { useTypeList } from "./useTypeList";

type Props = {
  value: PinType | "";
  onChange: (type: PinType | "") => void;
};

/**
 * The pin's type, chosen in a list that shows each type's badge, which a browser's own list cannot. Keys as a
 * browser's list: the focus stays on the field, the list says which type is shown.
 */
export function TypeField({ value, onChange }: Props) {
  const list = useTypeList(value, onChange);
  const id = useId();
  return (
    <div className="pin-field type-field">
      <span id={`${id}-label`} className="pin-label">
        {text.editor.type}
      </span>
      <button
        type="button"
        ref={list.field}
        role="combobox"
        className="type-field-button"
        aria-labelledby={`${id}-label`}
        aria-controls={`${id}-list`}
        aria-expanded={list.open}
        aria-activedescendant={list.open ? `${id}-${list.shown}` : undefined}
        aria-invalid={list.missing || undefined}
        aria-describedby={list.missing ? `${id}-missing` : undefined}
        onClick={() => (list.open ? list.setOpen(false) : list.show())}
        onKeyDown={list.onKeyDown}
        onBlur={() => list.setOpen(false)}
      >
        {value === "" ? (
          <span className="type-field-empty">{text.editor.chooseType}</span>
        ) : (
          <TypeChoice type={value} />
        )}
      </button>
      {list.open && <TypeList id={id} value={value} list={list} />}
      <TypeCheck id={id} value={value} list={list} />
    </div>
  );
}

type ListProps = { id: string; value: PinType | ""; list: ReturnType<typeof useTypeList> };

function TypeList({ id, value, list }: ListProps) {
  return (
    // A press on a type keeps the focus on the field, so the list does not close before the choice.
    <ul
      id={`${id}-list`}
      role="listbox"
      aria-labelledby={`${id}-label`}
      className="type-field-list"
      onMouseDown={(event) => event.preventDefault()}
    >
      {PIN_TYPES.map((type, index) => (
        <li
          key={type}
          id={`${id}-${index}`}
          role="option"
          aria-selected={type === value}
          data-shown={index === list.shown}
          onClick={() => list.choose(type)}
          onMouseEnter={() => list.setShown(index)}
        >
          <TypeChoice type={type} />
        </li>
      ))}
    </ul>
  );
}

function TypeCheck({ id, value, list }: ListProps) {
  return (
    <>
      {/* The browser stops the form while no type is chosen; the field says why instead of the browser's bubble. */}
      <input
        className="type-field-check"
        tabIndex={-1}
        aria-hidden="true"
        required
        value={value}
        onChange={() => undefined}
        onInvalid={(event) => {
          event.preventDefault();
          list.onMissing();
        }}
      />
      {list.missing && (
        <p id={`${id}-missing`} className="type-field-missing" role="alert">
          {text.editor.typeMissing}
        </p>
      )}
    </>
  );
}

function TypeChoice({ type }: { type: PinType }) {
  return (
    <span className="type-field-choice">
      <PinBadge type={type} />
      {text.pinTypes[type]}
    </span>
  );
}
