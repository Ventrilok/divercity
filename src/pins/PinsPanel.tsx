import { fr } from "../i18n/fr";
import { PinEditor, type PinEditorProps } from "./PinEditor";
import { PinSheet, type PinSheetProps } from "./PinSheet";
import "./pins.css";

export type PinsPanelProps = {
  open: boolean;
  onToggle: () => void;
  /** The chosen pin's sheet, when the panel shows it rather than the map. */
  sheet: PinSheetProps | null;
  /** The form of a pin, when one is open. */
  form: PinEditorProps | null;
};

/**
 * Beside the map, the form of a pin, or on a phone the whole sheet of the chosen pin. With neither, there is no panel:
 * the site's pins are listed on the pins page. Below 1024 px the panel folds to a handle that names what it holds.
 */
export function PinsPanel({ open, onToggle, sheet, form }: PinsPanelProps) {
  if (!form && !sheet) return null;
  const title = form ? editorTitle(form) : sheet?.pin.name;
  return (
    <aside className="pins-panel" aria-label={fr.pins.title} data-open={open}>
      <button
        type="button"
        className="pins-toggle"
        aria-expanded={open}
        aria-controls="pins-content"
        onClick={onToggle}
      >
        {title}
      </button>
      <div id="pins-content" className="pins-content">
        {form ? <PinEditor {...form} /> : sheet && <PinSheet key={sheet.pin.id} {...sheet} />}
      </div>
    </aside>
  );
}

function editorTitle(form: PinEditorProps): string {
  return form.editor.base ? fr.editor.editTitle : fr.editor.newTitle;
}
