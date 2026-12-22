import { text } from "../i18n/text";
import { SheetActions, type SheetAction } from "../ui/SheetActions";
import type { PinSheetProps } from "./PinSheet";

type Props = Pick<PinSheetProps, "actions" | "onMeasure" | "onShare">;

function actionsOf({ actions, onMeasure, onShare }: Props): SheetAction[] {
  const { edit, move, link } = text.sheetWords;
  const changes: SheetAction[] = actions
    ? [
        {
          icon: "edit",
          name: text.pins.edit,
          word: edit,
          tone: "dark",
          onPress: actions.onEdit,
        },
        { icon: "move", name: text.pins.move, word: move, onPress: actions.onMove },
      ]
    : [];
  return [
    { icon: "ruler", name: text.mapMenu.measureFrom, word: text.measure.start, onPress: onMeasure },
    { icon: "link", name: text.share.button, word: link, onPress: onShare },
    ...changes,
  ];
}

/** The pin's row of icons, everyday actions first: measure and link, then edit and move for a diver. */
export function PinActions(props: Props) {
  return <SheetActions actions={actionsOf(props)} remove={null} question={text.deletion.confirm} />;
}
