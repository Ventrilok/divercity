import { fr } from "../i18n/fr";
import { PinEditor, type PinEditorProps } from "./PinEditor";
import { PinSheet, type PinSheetProps } from "./PinSheet";
import { PinsListView, type PinsListViewProps } from "./PinsListView";
import type { PinsLoad } from "./usePins";

export type PinsPanelBodyProps = PinsListViewProps & {
  load: PinsLoad;
  /** The chosen pin's sheet, when the panel shows it rather than the map. */
  sheet: PinSheetProps | null;
  /** The form of a pin, when one is open. */
  form: PinEditorProps | null;
};

export function PinsPanelBody({ load, sheet, form, ...list }: PinsPanelBodyProps) {
  if (form) return <PinEditor {...form} />;
  if (sheet) return <PinSheet key={sheet.pin.id} {...sheet} />;
  if (load.status === "loading") return <p>{fr.pins.loading}</p>;
  // The failure and « Réessayer » show at the foot of the map.
  if (load.status === "failed") return null;
  if (load.pins.length === 0) return <p>{fr.pins.empty}</p>;
  return <PinsListView {...list} />;
}
