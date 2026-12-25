import { useEffect, useState } from "react";
import { text } from "../i18n/text";
import { formatDepthM } from "../lib/format";
import type { PinDraft } from "./draft";

const STILL_MS = 1_000;

/** The map's depth at the form's point, to read: it follows the pin. */
export function DepthLine({ depthM }: Pick<PinDraft, "depthM">) {
  const { depth, depthFromMap, depthReading, noDepthHere } = text.editor;
  const value = depthM == null ? depthReading : formatDepthM(depthM);
  const line = depthM === null ? noDepthHere : `${depth} ${value}`;
  // A screen reader hears the depth once it stays the same, not each one of a drag.
  const [said, setSaid] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSaid(line), STILL_MS);
    return () => clearTimeout(timer);
  }, [line]);

  return (
    <div className="card-depth">
      {depthM === null ? (
        <span className="card-depth-none">{noDepthHere}</span>
      ) : (
        <>
          <span className="card-depth-aside">
            <span>{depth}</span>
            <em>{depthFromMap}</em>
          </span>
          <span className={depthM === undefined ? "card-depth-none" : "number"}>{value}</span>
        </>
      )}
      <span className="visually-hidden" role="status">
        {said}
      </span>
    </div>
  );
}
