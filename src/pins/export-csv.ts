import type { Pin } from "../data/pin-row";
// The spreadsheet export stays French, like its column names, whatever the interface language (owner, 2026-12-17).
import { fr } from "../i18n/fr";
import { wgs84ToLv95 } from "../lib/coords";
import { roundDepthM, zurichDay } from "../lib/format";

const BOM = "\uFEFF";
const MAP_SOURCE = "swissBATHY3D, swisstopo";
const DIVER_SOURCE = "plongeur";
const HEADER = [
  "nom",
  "type",
  "profondeur_m",
  "source_profondeur",
  "est_lv95",
  "nord_lv95",
  "latitude",
  "longitude",
  "note",
  "modifiee_le",
];

// A spreadsheet runs a cell that starts with one of these as a formula.
const FORMULA_START = /^[=+\-@\t\r]/;

function field(text: string): string {
  const safe = FORMULA_START.test(text) ? `'${text}` : text;
  return /[;"\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

function decimal(value: number, digits: number): string {
  return value.toFixed(digits).replace(".", ",");
}

function depthFields(pin: Pin): string[] {
  if (pin.depthM === null) return ["", ""];
  return [String(roundDepthM(pin.depthM)), pin.depthTyped ? DIVER_SOURCE : MAP_SOURCE];
}

function pinRow(pin: Pin): string {
  const lv95 = wgs84ToLv95(pin.point);
  return [
    field(pin.name),
    fr.pinTypes[pin.type],
    ...depthFields(pin),
    String(Math.round(lv95.e)),
    String(Math.round(lv95.n)),
    decimal(pin.point.lat, 6),
    decimal(pin.point.lon, 6),
    field(pin.note),
    zurichDay(new Date(pin.updatedAt)),
  ].join(";");
}

export function pinsCsv(pins: readonly Pin[]): string {
  return BOM + [HEADER.join(";"), ...pins.map(pinRow)].map((line) => `${line}\r\n`).join("");
}
