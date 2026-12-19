import type { RefObject } from "react";
import { text } from "../i18n/text";
import { Icon } from "../ui/Icon";

type PhoneButtonsProps = {
  opener: RefObject<HTMLButtonElement | null>;
  onShow: () => void;
  onHide: () => void;
};

/** Below 768 px: the magnifying glass that opens the field, and the arrow that closes it. */
export function PhoneButtons({ opener, onShow, onHide }: PhoneButtonsProps) {
  return (
    <>
      <button
        ref={opener}
        type="button"
        className="search-show"
        aria-label={text.search.label}
        onClick={onShow}
      >
        <Icon name="search" />
      </button>
      <button type="button" className="search-hide" aria-label={text.search.close} onClick={onHide}>
        <Icon name="back" />
      </button>
    </>
  );
}
