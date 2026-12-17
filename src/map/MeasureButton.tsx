import { text } from "../i18n/text";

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
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
        <path d="M3 13 13 3l4 4L7 17z M6 10l2 2M9 7l2 2M12 4l2 2" />
      </svg>
    </button>
  );
}
