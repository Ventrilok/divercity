import type { Wgs84 } from "./coords";

const WGS84_SRID = 4326;
const LITTLE_ENDIAN = 1;
// Point geometry type (1) with the "has SRID" flag (0x20000000).
const POINT_WITH_SRID = 0x20000001;
const POINT_BYTES = 25;

/** Reads a little-endian EWKB hex point in SRID 4326, as PostGIS returns it. Anything else gives null. */
export function pointFromEwkb(hex: string): Wgs84 | null {
  if (hex.length !== POINT_BYTES * 2 || !/^[0-9a-fA-F]+$/.test(hex)) return null;
  const bytes = new Uint8Array(POINT_BYTES);
  for (let i = 0; i < POINT_BYTES; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  const view = new DataView(bytes.buffer);
  if (view.getUint8(0) !== LITTLE_ENDIAN) return null;
  if (view.getUint32(1, true) !== POINT_WITH_SRID) return null;
  if (view.getUint32(5, true) !== WGS84_SRID) return null;
  return { lon: view.getFloat64(9, true), lat: view.getFloat64(17, true) };
}

/** Writes a point as EWKT, the text form PostGIS accepts on insert. Longitude comes first. */
export function ewktPoint({ lat, lon }: Wgs84): string {
  return `SRID=${WGS84_SRID};POINT(${lon} ${lat})`;
}
