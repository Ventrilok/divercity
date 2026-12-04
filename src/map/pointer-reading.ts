import type { Wgs84 } from "../lib/coords";

export interface Reading {
  point: Wgs84;
  depthM: number | null;
  fromTap: boolean;
}

export function createPointerReading(
  readDepth: (point: Wgs84) => Promise<number | null>,
  show: (reading: Reading) => void,
): (point: Wgs84, fromTap: boolean) => void {
  let latestRequest = 0;
  return (point, fromTap) => {
    latestRequest += 1;
    const request = latestRequest;
    void readDepth(point).then((depthM) => {
      if (request === latestRequest) show({ point, depthM, fromTap });
    });
  };
}
