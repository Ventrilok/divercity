import { useEffect, useId, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { text } from "../i18n/text";
import { Icon } from "../ui/Icon";
import { PhoneButtons } from "./PhoneButtons";
import { SearchList, type SearchResult } from "./SearchList";
import { useKeyboardTop, usePhoneBar } from "./usePhoneBar";
import "./search.css";

export type SearchSource = {
  status: "loading" | "failed" | "loaded";
  find: (query: string) => SearchResult[];
};

/** Why the list is empty, or nothing when it is not: lakes and sites are found while the pins load. */
function messageOf(status: SearchSource["status"], found: number): string {
  if (found > 0) return "";
  if (status === "loading") return text.search.loading;
  if (status === "failed") return text.pins.loadFailed;
  return text.search.none;
}

/** What is typed, the results it finds while the list is open, and the one the arrows are on. */
function useResults(source: SearchSource, bar: ReturnType<typeof usePhoneBar>) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [refused, setRefused] = useState(false);
  const results = open ? source.find(query) : [];
  const last = results.length - 1;

  const type = (typed: string) => {
    setQuery(typed);
    setOpen(typed.trim() !== "");
    setActive(-1);
    setRefused(false);
  };
  const close = () => {
    setOpen(false);
    setRefused(false);
  };
  const choose = (result: SearchResult | undefined) => {
    if (!result) return;
    setOpen(false);
    // Refused, the text stays: the diver finds the result again once the form is finished.
    result.onChoose((opened) => {
      if (!opened) return setRefused(true);
      type("");
      bar.setShown(false);
    });
  };
  const keys: Partial<Record<string, () => void>> = {
    ArrowDown: () => setActive(active < last ? active + 1 : 0),
    ArrowUp: () => setActive(active > 0 ? active - 1 : last),
    Enter: () => choose(results[active] ?? results[0]),
    Escape: open || refused ? close : bar.hide,
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const act = (open || (event.key === "Escape" && (refused || bar.shown))) && keys[event.key];
    if (!act) return;
    // The arrows would move the cursor in the text, and Escape on the window also ends a measure.
    event.preventDefault();
    event.stopPropagation();
    act();
  };
  const activeId = results[active]?.id;
  return { query, open, results, activeId, refused, type, choose, onKeyDown, close };
}

/** Calls `onLeave` on a press, or a move of the keyboard, anywhere outside `area`. */
function useLeave(area: RefObject<HTMLElement | null>, onLeave: () => void) {
  useEffect(() => {
    const leave = ({ target }: Event) => {
      if (!(target instanceof Node && area.current?.contains(target))) onLeave();
    };
    // Capture: a marker or the map stopping the press must not keep the list open.
    document.addEventListener("pointerdown", leave, true);
    document.addEventListener("focusin", leave);
    return () => {
      document.removeEventListener("pointerdown", leave, true);
      document.removeEventListener("focusin", leave);
    };
  });
}

type SearchInputProps = {
  input: RefObject<HTMLInputElement | null>;
  listId: string;
  search: ReturnType<typeof useResults>;
};

/** Where the diver types, and the ✕ that empties it. */
function SearchInput({ input, listId, search }: SearchInputProps) {
  const { query, open, results, activeId, type, onKeyDown } = search;
  return (
    <>
      <Icon name="search" className="search-icon" />
      <input
        ref={input}
        role="combobox"
        aria-label={text.search.label}
        aria-autocomplete="list"
        aria-expanded={results.length > 0}
        aria-controls={listId}
        aria-activedescendant={activeId}
        placeholder={text.search.label}
        autoComplete="off"
        enterKeyHint="search"
        value={query}
        onChange={(event) => type(event.target.value)}
        onKeyDown={onKeyDown}
        // The text kept after a refusal or an Escape finds its results again.
        onClick={() => !open && type(query)}
      />
      {query !== "" && (
        <button
          type="button"
          className="search-clear"
          aria-label={text.search.clear}
          onClick={() => {
            type("");
            input.current?.focus();
          }}
        >
          <Icon name="close" />
        </button>
      )}
    </>
  );
}

/** The search of the top bar: the results drop under the field as the diver types. */
export function SearchField({ source }: { source: SearchSource }) {
  const area = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const bar = usePhoneBar(input);
  const search = useResults(source, bar);
  const { query, open, results, activeId, refused, type, choose, close } = search;

  useLeave(area, close);
  useKeyboardTop(area);

  return (
    <div ref={area} className="search" data-shown={bar.shown}>
      <PhoneButtons
        opener={bar.opener}
        onShow={() => {
          bar.show();
          type(query);
        }}
        onHide={() => {
          close();
          bar.hide();
        }}
      />
      <SearchInput input={input} listId={listId} search={search} />
      {results.length > 0 && (
        <SearchList id={listId} results={results} activeId={activeId} onChoose={choose} />
      )}
      {/* Always there: a screen reader announces only what changes inside it. */}
      <p role="status" className={refused ? "search-drop search-refused" : "search-drop"}>
        {refused && <Icon name="warning" />}
        {refused ? text.pins.finishEditing : open && messageOf(source.status, results.length)}
      </p>
    </div>
  );
}
