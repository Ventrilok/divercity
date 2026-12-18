import { useState } from "react";
import type { MapLayer } from "../lib/map-link";
import { text } from "../i18n/text";
import { ProfileRow } from "../ui/ProfileRow";
import { CoordinateFormatRow } from "./CoordinateFormatRow";
import { DisplayNameRow, type DisplayNameRowProps } from "./DisplayNameRow";
import { LanguageRow } from "./LanguageRow";
import { MapViewRow } from "./MapViewRow";
import { PasswordForm } from "./PasswordForm";

type Row = "display-name" | "coordinate-format" | "map-view" | "language" | "password";

/** The profile's cards of settings. One row opens at a time: opening one closes the other. */
export function ProfileSettings({
  mapView,
  ...props
}: DisplayNameRowProps & { mapView: MapLayer | null }) {
  const [open, setOpen] = useState<Row | null>(null);
  const row = (id: Row) => ({
    open: open === id,
    // A late close, after a save, leaves alone a row opened in the meantime.
    onOpenChange: (next: boolean) =>
      setOpen((current) => (next ? id : current === id ? null : current)),
  });
  return (
    <>
      <section className="profile-card">
        <h3>{text.account.personalInfo}</h3>
        <DisplayNameRow {...props} {...row("display-name")} />
      </section>
      <section className="profile-card">
        <h3>{text.account.preferences}</h3>
        <CoordinateFormatRow {...row("coordinate-format")} />
        <MapViewRow saved={mapView} {...row("map-view")} />
        <LanguageRow {...row("language")} />
      </section>
      <section className="profile-card">
        <h3>{text.account.security}</h3>
        <ProfileRow
          id="password"
          label={text.auth.password}
          summary={text.account.passwordSummary}
          {...row("password")}
        >
          <PasswordForm />
        </ProfileRow>
      </section>
    </>
  );
}
