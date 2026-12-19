import type { Wgs84 } from "./coords";

/** Directions to the point in Google Maps, from wherever the diver is: the address holds the point alone. */
export const directionsUrl = ({ lat, lon }: Wgs84) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(5)},${lon.toFixed(5)}`;
