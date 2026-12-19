import type { ReactNode } from "react";
import { text } from "../i18n/text";
import { PinEditor, type PinEditorProps } from "./PinEditor";
import { PinSheet, type PinSheetProps } from "./PinSheet";
import "./pins.css";

export type PinsPanelProps = {
  open: boolean;
  onToggle: () => void;
  /** The chosen pin's whole sheet, when the panel shows it rather than its short card on the map. */
  sheet: PinSheetProps | null;
  /** The form of a pin, when one is open. */
  form: PinEditorProps | null;
};

/**
 * What the screen shows in the panel in place of a pin, such as a site: the handle's words, the panel's name for a
 * screen reader, the content, its fold.
 */
export type PanelContent = {
  title: string;
  label: string;
  content: ReactNode;
  open: boolean;
  onToggle: () => void;
};

type Props = PinsPanelProps & { other: PanelContent | null };

/**
 * Beside or below the map, the form of a pin, or the whole sheet of the chosen pin, or what the screen puts in their
 * place. With none, there is no panel: the pins are listed on the pins page. Below the map the panel folds: a form to
 * a handle that names it, a sheet to its short card.
 */
export function PinsPanel({ other, ...pins }: Props) {
  if (other) {
    return (
      <PanelFrame
        title={other.title}
        label={other.label}
        open={other.open}
        onToggle={other.onToggle}
      >
        {other.content}
      </PanelFrame>
    );
  }
  const { sheet, form } = pins;
  if (!form && !sheet) return null;
  const title = form ? editorTitle(form) : (sheet?.pin.name ?? "");
  return (
    <PanelFrame title={title} label={text.pins.title} open={pins.open} onToggle={pins.onToggle}>
      {form ? <PinEditor {...form} /> : sheet && <PinSheet key={sheet.pin.id} {...sheet} />}
    </PanelFrame>
  );
}

type FrameProps = {
  title: string;
  label: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
};

function PanelFrame({ title, label, open, onToggle, children }: FrameProps) {
  return (
    <aside className="pins-panel" aria-label={label} data-open={open}>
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
        {children}
      </div>
    </aside>
  );
}

function editorTitle(form: PinEditorProps): string {
  return form.editor.base ? text.editor.editTitle : text.editor.newTitle;
}
