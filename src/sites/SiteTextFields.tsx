import { text } from "../i18n/text";
import type { SiteDraft } from "./site-panel-state";

type Props = { draft: SiteDraft; onChange: (draft: SiteDraft) => void };

/** A site's name and description, as a pin's name and note. */
export function SiteTextFields({ draft, onChange }: Props) {
  return (
    <>
      <label className="pin-field">
        <span className="pin-label">{text.sites.name}</span>
        <input
          type="text"
          required
          maxLength={80}
          value={draft.name}
          onChange={(event) => onChange({ ...draft, name: event.target.value })}
        />
      </label>
      <label className="pin-field">
        <span className="pin-label">{text.sites.description}</span>
        <textarea
          rows={3}
          maxLength={2000}
          value={draft.description}
          onChange={(event) => onChange({ ...draft, description: event.target.value })}
        />
      </label>
    </>
  );
}
