import { useEffect, useRef } from "react";
import { text } from "../i18n/text";
import type { ShareStatus as Status } from "../lib/share-or-copy";

/**
 * Under the actions: "Lien copié.", or the link in a field to copy by hand, selected when it appears. The panel
 * reads it out through `ShareAnnouncement`.
 */
export function ShareStatus({ status }: { status: Status }) {
  const field = useRef<HTMLInputElement>(null);
  const manual = status?.kind === "manual";

  useEffect(() => {
    if (manual) field.current?.select();
  }, [manual]);

  if (status?.kind === "copied") return <p>{text.share.copied}</p>;
  if (status?.kind !== "manual") return null;
  return (
    <p>
      <label>
        {text.share.copyThis}
        <input ref={field} className="pin-share-link" type="text" readOnly value={status.url} />
      </label>
    </p>
  );
}

/**
 * The live region of a pin's share, kept on the map's screen outside the panel and the cards, which come and go: the
 * sheet is remade for each pin, and « Partager » from the menu of another pin opens its sheet as the share starts. A
 * region that appears with its text is often not read out, so this one stays, empty without a status.
 */
export function ShareAnnouncement({ status }: { status: Status }) {
  return (
    <p role="status" className="visually-hidden">
      {status?.kind === "copied" && text.share.copied}
      {status?.kind === "manual" && `${text.share.copyThis} ${status.url}`}
    </p>
  );
}
