import { describe, expect, it } from "vitest";
import { fr } from "../i18n/fr";
import { openingHoursText } from "./opening-hours";

const shown = (written: string | null, locale = "fr-CH") =>
  openingHoursText(written, locale, fr.sites.places.hours);

describe("openingHoursText", () => {
  it("says day and night for 24/7", () => {
    expect(shown("24/7")).toBe("Jour et nuit");
  });

  it("knows nothing of missing, empty or unknown hours", () => {
    for (const written of [null, "", " ", "unknown"]) expect(shown(written)).toBeNull();
  });

  it("names the days and the months in the language, the hours as written", () => {
    expect(shown("Mo-Fr 08:00-12:00, 13:30-17:00")).toBe("lun.-ven. 08:00-12:00, 13:30-17:00");
    expect(shown("Mo-We,Su 08:00-17:00", "de-CH")).toBe("Mo-Mi, So 08:00-17:00");
    expect(shown("Tu 08:00-17:00", "en-GB")).toBe("Tue 08:00-17:00");
    expect(shown("Mar 01-Oct 30: 24/7")).toBe("mars 01-oct. 30: 24/7");
  });

  it("says holidays and closed days in words", () => {
    expect(shown("Su,PH off; SH closed")).toBe(
      "dim., jours fériés fermé; vacances scolaires fermé",
    );
  });

  it("leaves a mapper's own words alone", () => {
    expect(shown('Mo-Fr "Sa nur bei Anlässen"')).toBe('lun.-ven. "Sa nur bei Anlässen"');
    expect(shown("Saß, constructor")).toBe("Saß, constructor");
  });
});
