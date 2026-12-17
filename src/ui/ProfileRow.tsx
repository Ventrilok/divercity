import type { ReactNode } from "react";
import "./profile-row.css";

type ProfileRowProps = { label: string; htmlFor: string; children: ReactNode };

/** One setting of the profile: its label on the left, its field and messages on the right. */
export function ProfileRow({ label, htmlFor, children }: ProfileRowProps) {
  return (
    <div className="profile-row">
      <label className="profile-row-label" htmlFor={htmlFor}>
        {label}
      </label>
      <div className="profile-field">{children}</div>
    </div>
  );
}
