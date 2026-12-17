import { useEffect, useRef } from "react";
import { text } from "../i18n/text";
import type { ShareStatus } from "../lib/share-or-copy";
import "./map-menu.css";

/**
 * At the bottom of the map, in place of the depth, for a place shared from its menu: "Lien copié.", or the
 * link in a field to copy by hand, selected when it appears. The live region stays, empty without a status:
 * one that appears with its text is often not read out.
 */
export function PlaceShareStatus({ status }: { status: ShareStatus }) {
  const field = useRef<HTMLInputElement>(null);
  const manual = status?.kind === "manual";

  useEffect(() => {
    if (manual) field.current?.select();
  }, [manual]);

  return (
    <div role="status" className={status ? "map-card" : undefined}>
      {status?.kind === "copied" && text.share.copied}
      {status?.kind === "manual" && (
        <label>
          {text.share.copyThis}
          <input ref={field} className="place-share-link" type="text" readOnly value={status.url} />
        </label>
      )}
    </div>
  );
}
