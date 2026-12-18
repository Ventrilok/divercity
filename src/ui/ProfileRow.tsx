import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./Icon";
import "./profile-row.css";

type ProfileRowProps = {
  id: string;
  label: string;
  summary: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
};

/** One setting of the profile: its name and current value, opening in place on what changes it. */
export function ProfileRow({ id, label, summary, open, onOpenChange, children }: ProfileRowProps) {
  const head = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(open);
  // Closed from inside (saved, cancelled, picked), the focus would fall back to the page: it goes to the row.
  useEffect(() => {
    if (wasOpen.current && !open && document.activeElement === document.body) head.current?.focus();
    wasOpen.current = open;
  }, [open]);
  return (
    <div className="profile-row">
      <button
        ref={head}
        type="button"
        className="profile-row-head"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => onOpenChange(!open)}
      >
        <span className="profile-row-label">{label}</span>
        <span className="profile-row-summary">{summary}</span>
        <Icon name="chevronDown" className="profile-row-chevron" />
      </button>
      {/* Closing drops what was typed: the panel's fields are gone, not hidden. */}
      <div id={`${id}-panel`} className="profile-row-panel" hidden={!open}>
        {open && children}
      </div>
    </div>
  );
}
