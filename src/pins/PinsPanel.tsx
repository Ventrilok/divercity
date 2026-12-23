import { useRef, type ReactNode } from "react";
import { text } from "../i18n/text";
import { PinEditor, type PinEditorProps } from "./PinEditor";
import { PinSheet, type PinSheetProps } from "./PinSheet";
import { useAboveKeyboard } from "./useAboveKeyboard";
import { useClosingPanel } from "./useClosingPanel";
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
  const { shown, closing } = useClosingPanel(frameOf(other, pins));
  if (!shown) return null;
  return <PanelFrame {...shown} closing={closing} />;
}

function frameOf(other: PanelContent | null, pins: PinsPanelProps): FrameProps | null {
  if (other) return { ...other, children: other.content };
  const { sheet, form } = pins;
  if (!form && !sheet) return null;
  const title = form ? editorTitle(form) : (sheet?.pin.name ?? "");
  const children = form ? (
    <PinEditor {...form} />
  ) : (
    sheet && <PinSheet key={sheet.pin.id} {...sheet} />
  );
  return { title, label: text.pins.title, open: pins.open, onToggle: pins.onToggle, children };
}

type FrameProps = {
  title: string;
  label: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
};

/** While it slides shut, the panel is out of the keyboard's way. */
function PanelFrame({
  title,
  label,
  open,
  onToggle,
  children,
  closing,
}: FrameProps & { closing: boolean }) {
  const panel = useRef<HTMLElement>(null);
  useAboveKeyboard(panel);
  return (
    <aside
      ref={panel}
      className="pins-panel"
      aria-label={label}
      data-open={open}
      data-closing={closing}
      inert={closing}
    >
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
