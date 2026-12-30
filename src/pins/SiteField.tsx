import { useId, useLayoutEffect, useRef } from "react";
import type { Site } from "../data/site-row";
import { text } from "../i18n/text";
import type { Wgs84 } from "../lib/coords";
import type { NamedLake } from "../lib/lake-tiles";
import { siteChoice, siteLabel } from "./site-choice";

type Props = {
  /** The chosen site's id, or null while none is chosen. */
  site: string | null;
  sites: readonly Site[];
  /** Every water body, to tell apart two sites of the same name. */
  lakes: readonly NamedLake[];
  /** The pin's point: only the sites within 1 km of it are offered, the nearest first. */
  point: Wgs84;
  onChange: (site: string | null) => void;
};

/** The pin's site, among those within 1 km: a new site is made on the map, before its pins. */
export function SiteField({ site, sites, lakes, point, onChange }: Props) {
  const hint = useId();
  const field = useRef<HTMLSelectElement>(null);
  const { inReach, tooFar, unlisted, problem: why } = siteChoice(site, sites, point);
  const problem = why && { none: text.editor.noSite, "too-far": text.editor.siteTooFar }[why];
  const listed = tooFar ? [tooFar, ...inReach] : inReach;
  // As a refused position: the field is invalid for its form, so « Enregistrer » sends nothing and the browser
  // brings the diver back to it.
  useLayoutEffect(() => {
    field.current?.setCustomValidity(problem ?? "");
  }, [problem]);
  return (
    <>
      <label className="pin-field">
        <span className="pin-label">{text.editor.site}</span>
        <select
          ref={field}
          required
          value={site ?? ""}
          aria-invalid={problem !== null}
          aria-describedby={problem ? hint : undefined}
          onChange={({ target: { value } }) => onChange(value === "" ? null : value)}
        >
          {site === null && <option value="">{text.editor.chooseSite}</option>}
          {/* Without its own option the browser would show another site than the one the pin is saved to. */}
          {unlisted && <option value={site ?? ""}>{text.editor.currentSite}</option>}
          {listed.map((offered) => (
            <option key={offered.id} value={offered.id}>
              {siteLabel(offered, listed, lakes)}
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
