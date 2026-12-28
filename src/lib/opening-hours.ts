type HoursWords = { always: string; closed: string; holidays: string; schoolHolidays: string };

// OpenStreetMap's own abbreviations. 1 January 2024 is a Monday.
const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const dateOf = (month: number, day: number) => new Date(Date.UTC(2024, month, day));

function translations(locale: string, words: HoursWords): Map<string, string> {
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const month = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  return new Map([
    ...DAYS.map((name, i) => [name, weekday.format(dateOf(0, i + 1))] as const),
    ...MONTHS.map((name, i) => [name, month.format(dateOf(i, 1))] as const),
    ["PH", words.holidays],
    ["SH", words.schoolHolidays],
    ["off", words.closed],
    ["closed", words.closed],
  ]);
}

/** Opening hours as written in OpenStreetMap, their abbreviations in the language; `null` when not known. */
export function openingHoursText(
  written: string | null,
  locale: string,
  words: HoursWords,
): string | null {
  const hours = written?.trim() ?? "";
  if (hours === "" || hours === "unknown") return null;
  if (hours === "24/7") return words.always;
  const translated = translations(locale, words);
  // Text in quotes is a mapper's own remark. A list written without spaces gets them, to be read and to wrap.
  return hours.replace(/"[^"]*"|,(?=\S)|(?<!\p{L})\p{L}+(?!\p{L})/gu, (found) =>
    found === "," ? ", " : (translated.get(found) ?? found),
  );
}
