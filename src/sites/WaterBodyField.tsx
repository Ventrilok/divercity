import { useId, useLayoutEffect, useRef } from "react";
import type { Lake, WaterBodyKind } from "../data/lake-row";
import { text } from "../i18n/text";
import type { SiteForm } from "./site-panel-state";
import { lakeElsewhere, mustChooseLake, shownLake } from "./site-water-body";
import type { LakesState } from "./useLakes";

type Props = {
  form: SiteForm;
  lakes: LakesState;
  /** `null` for « Mon plan d'eau n'est pas dans la liste ». */
  onChange: (lakeId: string | null) => void;
};

const KINDS: readonly WaterBodyKind[] = ["lake", "river", "pond"];
// No lake id holds an underscore (lakes_id_format).
const NOT_LISTED = "_none";

/** What to say under the field, besides that the list cannot be read. */
function adviceOf(form: SiteForm, lakes: LakesState): string {
  if (lakes.status === "loading") return "";
  if (mustChooseLake(form, lakes)) return text.sites.lakeMissing;
  const elsewhere = lakeElsewhere(form, lakes.lakes);
  if (elsewhere) return text.sites.lakeElsewhere(elsewhere.name);
  return form.isNew && !form.lakeChosen ? text.sites.lakeSuggested : "";
}

/** The site's water body: the one the map suggests for a new site, until the diver chooses. */
export function WaterBodyField({ form, lakes, onChange }: Props) {
  const adviceId = useId();
  const box = useRef<HTMLDivElement>(null);
  const failed = lakes.status === "failed";
  const missing = lakes.status === "loaded" && mustChooseLake(form, lakes);
  const advice = failed ? text.sites.lakesUnread : adviceOf(form, lakes);
  const retry = () => {
    // The button goes while the list is read: the keyboard stays here rather than back at the top of the page.
    box.current?.focus();
    lakes.retry();
  };
  return (
    <div ref={box} tabIndex={-1}>
      {failed ? (
        <span className="pin-label">{text.sites.lake}</span>
      ) : (
        <LakeSelect form={form} lakes={lakes} adviceId={adviceId} onChange={onChange} />
      )}
      {/* Always there, so that a screen reader hears what it comes to say. */}
      <p id={adviceId} role="status" className={missing ? "pin-no-site" : "pin-follow"}>
        {advice}
      </p>
      {failed && (
        <button type="button" className="pins-retry" onClick={retry}>
          {text.pins.retry}
        </button>
      )}
    </div>
  );
}

function LakeSelect({ form, lakes, adviceId, onChange }: Props & { adviceId: string }) {
  const field = useRef<HTMLSelectElement>(null);
  const { lake, lakeMissing, lakeNotListed, lakeReading, lakeToChoose } = text.sites;
  const reading = lakes.status === "loading";
  const shown = reading ? undefined : shownLake(form, lakes.lakes);
  const mustChoose = mustChooseLake(form, lakes);
  const problem = mustChoose ? (reading ? lakeReading : lakeMissing) : "";
  // As a pin without a site: the field is invalid for its form, so « Enregistrer » sends nothing.
  useLayoutEffect(() => {
    field.current?.setCustomValidity(problem);
  }, [problem]);
  return (
    <label className="pin-field">
      <span className="pin-label">{lake}</span>
      <select
        ref={field}
        value={shown === null ? NOT_LISTED : (shown ?? "")}
        aria-invalid={mustChoose && !reading}
        aria-describedby={adviceId}
        onChange={({ target: { value } }) => onChange(value === NOT_LISTED ? null : value)}
      >
        {shown === undefined && (
          <option value="" disabled={!reading}>
            {reading ? lakeReading : lakeToChoose}
          </option>
        )}
        {!reading && (
          <>
            {KINDS.map((kind) => (
              <LakeGroup key={kind} kind={kind} lakes={lakes.lakes} />
            ))}
            <option value={NOT_LISTED}>{lakeNotListed}</option>
          </>
        )}
      </select>
    </label>
  );
}

function LakeGroup({ kind, lakes }: { kind: WaterBodyKind; lakes: readonly Lake[] }) {
  const ofKind = lakes
    .filter((lake) => lake.kind === kind)
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));
  if (ofKind.length === 0) return null;
  return (
    <optgroup label={text.sites.lakeKinds[kind]}>
      {ofKind.map(({ id, name }) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </optgroup>
  );
}
