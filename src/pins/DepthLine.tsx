import { useEffect, useRef, useState } from "react";
import { text } from "../i18n/text";
import { formatDepthM } from "../lib/format";
import { DepthField } from "./DepthField";
import type { PinDraft } from "./draft";

const STILL_MS = 1_000;

type Props = Pick<PinDraft, "depthM" | "typedDepth"> & {
  onType: (typedDepth: string) => void;
  onRetry: () => void;
};

/** The map's depth at the form's point, to read: it follows the pin. Where the map has none, a field. */
export function DepthLine({ depthM, typedDepth, onType, onRetry }: Props) {
  const { depth, depthReading, depthUnread, noDepthHere } = text.editor;
  const box = useRef<HTMLDivElement>(null);
  const value = typeof depthM === "number" ? formatDepthM(depthM) : depthReading;
  // What is said in place of « Profondeur » and its value.
  const missing = depthM === "failed" ? depthUnread : depthM === null && noDepthHere;
  const line = missing || `${depth} ${value}`;
  // A screen reader hears the depth once it stays the same, not each one of a drag.
  const [said, setSaid] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSaid(line), STILL_MS);
    return () => clearTimeout(timer);
  }, [line]);
  const retry = () => {
    // The button goes while the depth is read: the keyboard stays here rather than back at the top of the page.
    box.current?.focus();
    onRetry();
  };

  return (
    <div ref={box} tabIndex={-1} className="card-depth">
      {depthM === null ? (
        <DepthField value={typedDepth} onChange={onType} />
      ) : missing ? (
        <span className="card-depth-none">{missing}</span>
      ) : (
        <>
          <span className="card-depth-aside">
            <span>{depth}</span>
          </span>
          <span className={depthM === undefined ? "card-depth-none" : "number"}>{value}</span>
        </>
      )}
      {depthM === "failed" && (
        <button type="button" className="pins-retry" onClick={retry}>
          {text.pins.retry}
        </button>
      )}
      <span className="visually-hidden" role="status">
        {said}
      </span>
    </div>
  );
}
