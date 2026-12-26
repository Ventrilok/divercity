import type { Pin } from "../data/pin-row";
import { dateLocale, text } from "../i18n/text";
import { formatDay } from "../lib/format";
import { Icon } from "../ui/Icon";
import type { RemoveControl } from "../ui/SheetActions";
import { SheetFoot } from "../ui/SheetFoot";
import { SheetRemove } from "../ui/SheetRemove";

type Props = {
  pin: Pin;
  /** When the signed-in diver last saw it; `null` if never. */
  seenAt: string | null;
  /** `null` for a visitor. */
  remove: RemoveControl | null;
};

/** The foot of a pin's sheet: the diver's own sighting, then its last change and « Supprimer ». */
export function PinFoot({ pin, seenAt, remove }: Props) {
  const day = (instant: string) => formatDay(instant, dateLocale());
  return (
    <>
      {seenAt && (
        <p className="sheet-mine">
          <Icon name="check" />
          {text.sightings.byYou(day(seenAt))}
        </p>
      )}
      <SheetFoot modified={text.pins.modified(day(pin.updatedAt))} author={pin.authorName}>
        {remove && <SheetRemove remove={remove} question={text.deletion.confirm} />}
      </SheetFoot>
    </>
  );
}
