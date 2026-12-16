import { useId, useLayoutEffect, useRef } from "react";
import type { Site } from "../data/site-row";
import { fr } from "../i18n/fr";
import type { Wgs84 } from "../lib/coords";
import { siteChoice } from "./site-choice";

type Props = {
  /** The chosen site's id, or null while none is chosen. */
  site: string | null;
  sites: readonly Site[];
  /** The pin's point: only the sites within 1 km of it are offered, the nearest first. */
  point: Wgs84;
  onChange: (site: string | null) => void;
};

const PROBLEM_TEXT = { none: fr.editor.noSite, "too-far": fr.editor.siteTooFar };

/** The pin's site, among those within 1 km: a new site is made on the map, before its pins. */
export function SiteField({ site, sites, point, onChange }: Props) {
  const hint = useId();
  const field = useRef<HTMLSelectElement>(null);
  const { inReach, tooFar, unlisted, problem: why } = siteChoice(site, sites, point);
  const problem = why && PROBLEM_TEXT[why];
  // As a refused position: the field is invalid for its form, so « Enregistrer » sends nothing and the browser
  // brings the diver back to it.
  useLayoutEffect(() => {
    field.current?.setCustomValidity(problem ?? "");
  }, [problem]);
  return (
    <>
      <label className="pin-field">
        <span className="pin-label">{fr.editor.site}</span>
        <select
          ref={field}
          required
          value={site ?? ""}
          aria-invalid={problem !== null}
          aria-describedby={problem ? hint : undefined}
          onChange={({ target: { value } }) => onChange(value === "" ? null : value)}
        >
          {site === null && <option value="">{fr.editor.chooseSite}</option>}
          {/* Without its own option the browser would show another site than the one the pin is saved to. */}
          {unlisted && <option value={site ?? ""}>{fr.editor.currentSite}</option>}
          {tooFar && <option value={tooFar.id}>{tooFar.name}</option>}
          {inReach.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {problem && (
        <p id={hint} className="pin-no-site">
          {problem}
        </p>
      )}
    </>
  );
}
