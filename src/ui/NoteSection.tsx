import { webLinks } from "../lib/web-links";
import { Icon } from "./Icon";
import { SheetSection } from "./SheetSection";

/** A diver's text, always as plain text, then the web addresses it holds as links; nothing without a text. */
export function NoteSection({ title, text }: { title: string; text: string }) {
  if (text.trim() === "") return null;
  const links = webLinks(text);
  return (
    <SheetSection title={title}>
      <p className="pin-note">{text}</p>
      {links.length > 0 && (
        <ul className="sheet-info">
          {links.map(({ href, host }) => (
            <li key={href}>
              {/* Two pages of one site show the same words: the whole address tells them apart. */}
              <a
                className="sheet-info-row sheet-info-link"
                href={href}
                target="_blank"
                rel="nofollow ugc noopener noreferrer"
                aria-label={href}
              >
                <Icon name="external" />
                <span className="sheet-info-text">{host}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </SheetSection>
  );
}
