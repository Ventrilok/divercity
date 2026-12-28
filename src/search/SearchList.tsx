import { useEffect, type ReactNode } from "react";
import { text } from "../i18n/text";

export type SearchResult = {
  id: string;
  name: string;
  /** The other name it was found by, and what tells it apart from another of the same name; `null` with neither. */
  detail: string | null;
  icon: ReactNode;
  /** Asks for the result; `settle` then says whether it opened, or was refused as a form is in progress. */
  onChoose: (settle: (opened: boolean) => void) => void;
};

type SearchListProps = {
  id: string;
  results: readonly SearchResult[];
  /** The result the arrows are on; the keyboard itself stays in the field. */
  activeId: string | undefined;
  onChoose: (result: SearchResult) => void;
};

export function SearchList({ id, results, activeId, onChoose }: SearchListProps) {
  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);
  return (
    <ul
      id={id}
      className="search-drop"
      role="listbox"
      aria-label={text.search.label}
      // It scrolls, and browsers would make it a stop of the Tab key.
      tabIndex={-1}
      // A press on the list leaves the keyboard in the field.
      onMouseDown={(event) => event.preventDefault()}
    >
      {results.map((result) => (
        <li
          key={result.id}
          id={result.id}
          className="search-result"
          role="option"
          aria-selected={result.id === activeId}
          onClick={() => onChoose(result)}
        >
          {result.icon}
          <span className="search-result-text">
            {result.name}
            {result.detail && <span className="search-result-detail">{result.detail}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
