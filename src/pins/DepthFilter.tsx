import { text } from "../i18n/text";

type Props = {
  /** The deepest pin the other filters leave, where the slider ends: there, no limit is set. */
  deepestM: number;
  /** `null`, no limit. */
  limitM: number | null;
  onChange: (limitM: number | null) => void;
};

/** The deepest pins to show, on a slider. */
export function DepthFilter({ deepestM, limitM, onChange }: Props) {
  const { depth, upTo, anyDepth } = text.pinsPage;
  const shown = limitM === null ? anyDepth : upTo(limitM);
  return (
    <label className="pins-sort">
      {depth}
      <span className="pins-depth">
        <input
          type="range"
          min={0}
          max={deepestM}
          value={limitM ?? deepestM}
          aria-valuetext={shown}
          onChange={({ target }) => {
            const chosenM = target.valueAsNumber;
            onChange(chosenM < deepestM ? chosenM : null);
          }}
        />
        <span className="pins-depth-limit" aria-hidden="true">
          {shown}
        </span>
      </span>
    </label>
  );
}
