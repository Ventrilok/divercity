import { useId, useLayoutEffect, useRef, useState } from "react";
import { text } from "../i18n/text";
import { parseDepthM } from "../lib/parse-depth";

type Props = { value: string; onChange: (typedDepth: string) => void };

/** The depth as a diver gives it, where the map has none. */
export function DepthField({ value, onChange }: Props) {
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  // « 0 » is on its way to « 0,5 »: the message waits until the diver leaves the field or saves.
  const [typing, setTyping] = useState(false);
  const invalid = parseDepthM(value) === "invalid";
  const refused = invalid && !typing;
  // As a refused position: « Enregistrer » sends nothing and the browser brings the diver back to the field.
  useLayoutEffect(() => {
    field.current?.setCustomValidity(invalid ? text.editor.depthRefused : "");
  }, [invalid]);
  return (
    <>
      <label htmlFor={id} className="pin-label">
        {text.editor.depthOptional}
        <span className="visually-hidden"> {text.editor.inMetres}</span>
      </label>
      <span className="depth-entry">
        <input
          ref={field}
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          aria-invalid={refused}
          aria-describedby={refused ? `${id}-message` : undefined}
          onChange={(event) => {
            setTyping(true);
            onChange(event.target.value);
          }}
          onBlur={() => setTyping(false)}
          onInvalid={() => setTyping(false)}
        />
        <span aria-hidden="true">m</span>
      </span>
      {refused && (
        <p id={`${id}-message`} role="alert" className="depth-refused">
          {text.editor.depthRefused}
        </p>
      )}
    </>
  );
}
