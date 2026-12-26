import { text } from "../i18n/text";
import { seenButton } from "../ui/pin-sighting";
import { SheetActions, type SheetAction } from "../ui/SheetActions";
import type { PinSheetProps } from "./PinSheet";

type Props = Pick<PinSheetProps, "actions" | "sighting" | "onMeasure" | "onShare">;

function actionsOf({ actions, sighting, onMeasure, onShare }: Props): SheetAction[] {
  const { edit, move, link } = text.sheetWords;
  const { word, wordAgain } = text.sightings;
  const button = seenButton(sighting);
  const seen = button ? [{ ...button, word: sighting.mineAt === null ? word : wordAgain }] : [];
  const measure: SheetAction = {
    icon: "ruler",
    name: text.mapMenu.measureFrom,
    word: text.measure.start,
    onPress: onMeasure,
  };
  const share: SheetAction = {
    icon: "link",
    name: text.share.button,
    word: link,
    onPress: onShare,
  };
  // The short card, and a visitor's sheet.
  if (!actions) return [measure, ...seen, share];
  return [
    measure,
    share,
    ...seen,
    { icon: "edit", name: text.pins.edit, word: edit, onPress: actions.onEdit },
    { icon: "move", name: text.pins.move, word: move, onPress: actions.onMove },
  ];
}

/** The pin's row of icons, everyday actions first: measure, link and « Je l'ai vue », then edit and move for a diver. */
export function PinActions(props: Props) {
  return <SheetActions actions={actionsOf(props)} remove={null} question={text.deletion.confirm} />;
}
