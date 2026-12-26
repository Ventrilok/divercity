import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { setCoordinateFormat } from "../i18n/coordinate-format";
import { PositionRow } from "./PositionRow";

const BOUDRY = { lat: 46.952389, lon: 6.873774 };

const drawn = () => renderToStaticMarkup(createElement(PositionRow, { point: BOUDRY }));

describe("PositionRow", () => {
  afterEach(() => setCoordinateFormat("wgs84"));

  it("shows WGS 84 decimal until a format is chosen", () => {
    expect(drawn()).toContain("46.95239, 6.87377");
  });

  it("shows the position in the chosen format", () => {
    setCoordinateFormat("lv95");
    expect(drawn()).toContain("2&#x27;557&#x27;");
  });
});
