import { text } from "../i18n/text";

type Props = { typed: string; onChange: (typed: string) => void };

/** The deepest pins to show: empty, every pin does. */
export function DepthFilter({ typed, onChange }: Props) {
  const { depth, upTo } = text.pinsPage;
  return (
    <label className="pins-sort">
      {depth}
      <span className="pins-depth">
        {upTo}
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={typed}
          onChange={(event) => onChange(event.target.value)}
        />
        m
      </span>
    </label>
  );
}
