import { text } from "../i18n/text";
import { Icon } from "../ui/Icon";

type Props = { active: boolean; onPress: () => void };

/** Orange while measuring; pressing it again ends the measure. */
export function MeasureButton({ active, onPress }: Props) {
  return (
    <button
      type="button"
      className="measure-button"
      aria-label={text.measure.start}
      title={text.measure.start}
      aria-pressed={active}
      onClick={onPress}
    >
      <Icon name="ruler" />
    </button>
  );
}
