import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Wgs84 } from "../lib/coords";
import { SiteEmergency } from "./SiteEmergency";

const BOUDRY = { lat: 46.9524, lon: 6.8738 };
const EVIAN = { lat: 46.4015, lon: 6.5885 };

/** The title, then each number called and its words. */
const callsFrom = (point: Wgs84) => {
  const html = renderToStaticMarkup(createElement(SiteEmergency, { point }));
  return [...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/g)].map(
    ([, href = "", words = ""]) => [href, words.replace(/<[^>]+>/g, "")],
  );
};

describe("SiteEmergency", () => {
  it("calls the ambulance and Rega in Switzerland", () => {
    expect(callsFrom(BOUDRY)).toEqual([
      ["tel:144", "144 Ambulance"],
      ["tel:1414", "1414 Rega"],
    ]);
  });

  it("calls 112 elsewhere", () => {
    expect(callsFrom(EVIAN)).toEqual([["tel:112", "112 Urgences"]]);
  });
});
