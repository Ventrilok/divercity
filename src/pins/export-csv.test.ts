import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { pinsCsv } from "./export-csv";

const PIN: Pin = {
  id: "p1",
  siteId: "boudry",
  name: '=Épave; "la grande"',
  type: "wreck",
  point: { lat: 46.952388, lon: 6.873768 },
  depthM: 12.5,
  depthTyped: false,
  note: "Ligne 1\nLigne 2",
  updatedAt: "2026-12-05T23:30:00+00:00",
  authorName: "Marin",
  createdBy: null,
};

const HEADER =
  "﻿nom;type;profondeur_m;source_profondeur;est_lv95;nord_lv95;latitude;longitude;note;modifiee_le\r\n";

function body(csv: string): string {
  return csv.slice(HEADER.length);
}

describe("pinsCsv", () => {
  it("writes a CSV for a French spreadsheet", () => {
    expect(pinsCsv([PIN])).toBe(
      HEADER +
        '"\'=Épave; ""la grande""";Épave;13;swissBATHY3D, swisstopo;2557001;1200301;46,952388;6,873768;"Ligne 1\nLigne 2";2026-12-06\r\n',
    );
  });

  it("leaves the depth empty when there is none", () => {
    const line = body(pinsCsv([{ ...PIN, depthM: null }]));
    expect(line).toContain(";Épave;;;2557001;");
  });

  it("says when a diver gave the depth", () => {
    const line = body(pinsCsv([{ ...PIN, depthTyped: true }]));
    expect(line).toContain(";Épave;13;plongeur;2557001;");
  });

  it("neutralises every formula start", () => {
    const start = (name: string) => body(pinsCsv([{ ...PIN, name }]));
    expect(start("+a")).toMatch(/^'\+a;/);
    expect(start("-a")).toMatch(/^'-a;/);
    expect(start("@a")).toMatch(/^'@a;/);
    expect(start("\ta")).toMatch(/^'\ta;/);
    expect(start("\ra")).toMatch(/^"'\ra";/);
  });

  it("writes only the header when no pin is shown", () => {
    expect(pinsCsv([])).toBe(HEADER);
  });
});
