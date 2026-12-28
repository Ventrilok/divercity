import { useId } from "react";
import type { SiteFacts, SiteLevel } from "../data/site-row";
import { text } from "../i18n/text";
import "./site-facts.css";

type Props = { facts: SiteFacts; onChange: (facts: SiteFacts) => void };

const LEVELS: readonly SiteLevel[] = ["beginner", "intermediate", "advanced"];
// As the database's own limit.
const MAX_LENGTH = 500;

/** A site's practical facts, none required: how one gets into the water, how hard the dive is, then three texts. */
export function SiteFactsFields({ facts, onChange }: Props) {
  const words = text.sites.facts;
  return (
    <>
      <fieldset className="pin-field">
        <legend className="pin-label">{words.wayIn}</legend>
        <div className="site-ways">
          {(["fromShore", "byBoat"] as const).map((way) => (
            <label key={way} className="site-choice">
              <input
                type="checkbox"
                checked={facts[way]}
                onChange={(event) => onChange({ ...facts, [way]: event.target.checked })}
              />
              {words[way]}
            </label>
          ))}
        </div>
      </fieldset>
      <LevelField level={facts.level} onChange={(level) => onChange({ ...facts, level })} />
      {(["accessNote", "entryNote", "dangers"] as const).map((note) => (
        <label key={note} className="pin-field">
          <span className="pin-label">{words[note]}</span>
          <textarea
            rows={3}
            maxLength={MAX_LENGTH}
            value={facts[note]}
            onChange={(event) => onChange({ ...facts, [note]: event.target.value })}
          />
        </label>
      ))}
    </>
  );
}

type LevelProps = { level: SiteLevel | null; onChange: (level: SiteLevel | null) => void };

function LevelField({ level, onChange }: LevelProps) {
  const id = useId();
  const words = text.sites.facts;
  return (
    <fieldset className="pin-field">
      <legend className="pin-label">{words.level}</legend>
      {LEVELS.map((value) => (
        <label key={value} className="site-choice">
          {/* Named by the level alone; a screen reader then reads its definition. */}
          <input
            type="radio"
            name={id}
            checked={level === value}
            aria-labelledby={`${id}-${value}`}
            aria-describedby={`${id}-${value}-definition`}
            onChange={() => onChange(value)}
          />
          <span>
            <span id={`${id}-${value}`} className="site-level-name">
              {words.levels[value].name}
            </span>
            <span id={`${id}-${value}-definition`} className="site-level-definition">
              {words.levels[value].definition}
            </span>
          </span>
        </label>
      ))}
      <label className="site-choice">
        <input type="radio" name={id} checked={level === null} onChange={() => onChange(null)} />
        {words.levelUnknown}
      </label>
    </fieldset>
  );
}
