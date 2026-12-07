import { useEffect, useRef } from "react";
import { fr } from "../i18n/fr";
import type { ShareStatus as Status } from "../lib/share-or-copy";

/** Under the actions: "Lien copié.", or the link in a field to copy by hand, selected when it appears. */
export function ShareStatus({ status }: { status: Status }) {
  const field = useRef<HTMLInputElement>(null);
  const manual = status?.kind === "manual";

  useEffect(() => {
    if (manual) field.current?.select();
  }, [manual]);

  if (!status) return null;
  if (status.kind === "copied") return <p role="status">{fr.share.copied}</p>;
  return (
    <p role="status">
      <label>
        {fr.share.copyThis}
        <input ref={field} className="pin-share-link" type="text" readOnly value={status.url} />
      </label>
    </p>
  );
}
