import type { Bounds } from "./bounds";
import type { Wgs84 } from "./coords";

const WGS84_SRID = 4326;
const LITTLE_ENDIAN = 1;
// Point geometry type (1) with the "has SRID" flag (0x20000000).
const POINT_WITH_SRID = 0x20000001;
const POINT_BYTES = 25;
const POLYGON_WITH_SRID = 0x20000003;
// Byte order, type, SRID, number of rings, number of points in the first ring.
const POLYGON_HEADER_BYTES = 17;
const POSITION_BYTES = 16;

/** The bytes of a little-endian EWKB hex geometry of this type in SRID 4326, or null for anything else. */
function viewOfEwkb(hex: string, type: number, minBytes: number): DataView | null {
  if (hex.length < minBytes * 2 || !/^([0-9a-fA-F]{2})+$/.test(hex)) return null;
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  const view = new DataView(bytes.buffer);
  if (view.getUint8(0) !== LITTLE_ENDIAN) return null;
  if (view.getUint32(1, true) !== type) return null;
  if (view.getUint32(5, true) !== WGS84_SRID) return null;
  return view;
}

/** Reads a little-endian EWKB hex point in SRID 4326, as PostGIS returns it. Anything else gives null. */
export function pointFromEwkb(hex: string): Wgs84 | null {
  const view = viewOfEwkb(hex, POINT_WITH_SRID, POINT_BYTES);
  if (view?.byteLength !== POINT_BYTES) return null;
  return { lon: view.getFloat64(9, true), lat: view.getFloat64(17, true) };
}

/** Reads the extent of a little-endian EWKB hex polygon in SRID 4326, from its outer ring. Anything else gives null. */
export function boundsFromEwkb(hex: string): Bounds | null {
  const view = viewOfEwkb(hex, POLYGON_WITH_SRID, POLYGON_HEADER_BYTES);
  if (!view) return null;
  const count = view.getUint32(13, true);
  if (count === 0 || view.byteLength < POLYGON_HEADER_BYTES + count * POSITION_BYTES) return null;
  const ring = Array.from({ length: count }, (_, i) => POLYGON_HEADER_BYTES + i * POSITION_BYTES);
  const lons = ring.map((at) => view.getFloat64(at, true));
  const lats = ring.map((at) => view.getFloat64(at + 8, true));
  return {
    west: Math.min(...lons),
    south: Math.min(...lats),
    east: Math.max(...lons),
    north: Math.max(...lats),
  };
}

/** Writes a point as EWKT, the text form PostGIS accepts on insert. Longitude comes first. */
export function ewktPoint({ lat, lon }: Wgs84): string {
  return `SRID=${WGS84_SRID};POINT(${lon} ${lat})`;
}
