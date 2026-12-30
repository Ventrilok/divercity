import { useEffect, useRef } from "react";
import type { Failure } from "../data/write-result";
import { text } from "../i18n/text";
import type { Wgs84 } from "../lib/coords";
import { PositionField } from "../ui/PositionField";
import type { SiteDraft, SiteForm as Form } from "./site-panel-state";
import { siteFailureText } from "./site-failures";
import { SiteFactsFields } from "./SiteFactsFields";
import { SiteTextFields } from "./SiteTextFields";
import type { LakesState } from "./useLakes";
import { WaterBodyField } from "./WaterBodyField";
import "../ui/editor.css";
import "../ui/sheet.css";

export type SiteFormProps = {
  form: Form;
  /** A save is under way. */
  busy: boolean;
  failure: Failure | null;
  /** The site's live pins that would lie more than 1 km from the entry under the mark: the save is blocked. */
  strandedPins: number;
  lakes: LakesState;
  onChange: (change: Partial<SiteDraft>) => void;
  onChooseLake: (lakeId: string | null) => void;
  onSave: () => void;
  onCancel: () => void;
  /** For an existing site: « Déplacer » and « Annuler le déplacement ». */
  onStartMove: () => void;
  onCancelMove: () => void;
  /** A position typed while the entry follows the map: the map brings it under the mark. */
  onPoint: (point: Wgs84) => void;
};

/** A site's form, laid out as a pin's: its name, its water body, its description, its entry point and its facts. */
export function SiteForm(props: SiteFormProps) {
  const { form, onChange, onSave } = props;
  const { draft, isNew, following } = form;
  const title = useRef<HTMLHeadingElement>(null);
  const move = isNew ? null : { onStart: props.onStartMove, onCancel: props.onCancelMove };

  useEffect(() => {
    title.current?.focus();
  }, []);

  return (
    <form
      className="pin-editor site-form"
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
    >
      <div className="pin-fields">
        <h3 ref={title} tabIndex={-1}>
          {isNew ? text.sites.newTitle : text.sites.editTitle}
        </h3>
        <SiteTextFields draft={draft} onChange={onChange}>
          <WaterBodyField form={form} lakes={props.lakes} onChange={props.onChooseLake} />
        </SiteTextFields>
        {draft.entry && (
          <PositionField
            point={draft.entry}
            hint={isNew ? text.sites.addPrompt : text.sites.movePrompt}
            following={following}
            move={move}
            onPoint={props.onPoint}
            problem={props.strandedPins > 0 ? text.sites.stranded(props.strandedPins) : null}
          />
        )}
        <SiteFactsFields facts={draft.facts} onChange={(facts) => onChange({ ...draft, facts })} />
      </div>
      <SiteFormFoot {...props} />
    </form>
  );
}

// In sight while the fields scroll, as a pin's.
function SiteFormFoot({ busy, failure, onCancel }: SiteFormProps) {
  return (
    <div className="pin-foot">
      {failure && <p role="alert">{siteFailureText(failure)}</p>}
      {/* While a save is under way both buttons are off: a cancel then would race the reload. */}
      <div className="pin-actions">
        <button
          type="button"
          className="pin-cancel button-secondary"
          disabled={busy}
          onClick={onCancel}
        >
          {text.sites.cancel}
        </button>
        <button type="submit" className="pin-save button-primary" disabled={busy}>
          {text.sites.save}
        </button>
      </div>
    </div>
  );
}
