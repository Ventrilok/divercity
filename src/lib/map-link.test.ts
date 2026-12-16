import { expect, test } from "vitest";
import { mapLinkSearch, pinLink, placeLink, readMapLink } from "./map-link";

const PIN = "6f1c2b8e-3d4a-4e5f-9a0b-1c2d3e4f5a6b";

test("reads a view link", () => {
  expect(readMapLink("?lat=46.95239&lon=6.87377&zoom=15.2&view=aerial")).toEqual({
    camera: { lat: 46.95239, lon: 6.87377, zoom: 15.2 },
    layer: "aerial",
    pinId: null,
  });
});

test.each([
  "?lat=46.95&lon=6.87",
  "?lat=91&lon=6.87&zoom=15",
  "?lat=46.95&lon=6.87&zoom=abc",
  "?lat=&lon=6.87&zoom=15",
])("ignores the camera of %s", (search) => expect(readMapLink(search).camera).toBeNull());

test("keeps a zoom of 20 and clamps a higher one to 20", () => {
  expect(readMapLink("?lat=46.95&lon=6.87&zoom=20").camera?.zoom).toBe(20);
  expect(readMapLink("?lat=46.95&lon=6.87&zoom=21").camera?.zoom).toBe(20);
});

test("opens on the national map when the link names no view or an unknown one", () => {
  expect(readMapLink("").layer).toBe("national");
  expect(readMapLink("?view=sonar").layer).toBe("national");
});

test("keeps the bathymetry a link names", () => {
  expect(readMapLink("?view=bathymetry").layer).toBe("bathymetry");
});

test("keeps a pin id and drops anything else", () => {
  expect(readMapLink(`?pin=${PIN}`).pinId).toBe(PIN);
  expect(readMapLink("?pin=1").pinId).toBeNull();
});

test("reads an uppercase pin id as the lowercase one the database holds", () => {
  expect(readMapLink(`?pin=${PIN.toUpperCase()}`).pinId).toBe(PIN);
});

test("writes a rounded view, with the open pin", () => {
  const view = { lat: 46.952388123, lon: 6.873768456, zoom: 15.26, layer: "national" } as const;
  expect(mapLinkSearch(view, null)).toBe("?lat=46.95239&lon=6.87377&zoom=15.3&view=national");
  expect(mapLinkSearch(view, PIN)).toBe(
    `?lat=46.95239&lon=6.87377&zoom=15.3&view=national&pin=${PIN}`,
  );
});

test("reads back what it writes", () => {
  const view = { lat: 46.95239, lon: 6.87377, zoom: 17, layer: "aerial" } as const;
  expect(readMapLink(mapLinkSearch(view, PIN))).toEqual({
    camera: { lat: 46.95239, lon: 6.87377, zoom: 17 },
    layer: "aerial",
    pinId: PIN,
  });
});

test("links a pin on the map screen", () => {
  expect(pinLink("https://divercity.me", PIN)).toBe(`https://divercity.me/boudry-plage?pin=${PIN}`);
});

test("links a place at the zoom and on the basemap of the moment, with no pin", () => {
  const view = { lat: 46.95, lon: 6.85, zoom: 15.234, layer: "aerial" } as const;
  expect(placeLink("https://divercity.me", view)).toBe(
    "https://divercity.me/boudry-plage?lat=46.95000&lon=6.85000&zoom=15.2&view=aerial",
  );
});
