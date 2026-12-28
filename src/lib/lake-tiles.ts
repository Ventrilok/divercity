export type NamedLake = { id: string; name: string };

/** What the map needs to draw one lake: its tiles live under `tilesUrl` on this site. */
export type LakeTiles = NamedLake & { tilesUrl: string };

/** The water bodies the map draws and reads depths from: the others, without a depth map, only have a name. */
export function mappedLakes<T extends { tilesUrl: string | null }>(lakes: readonly T[]) {
  return lakes.flatMap((lake) =>
    lake.tilesUrl === null ? [] : [{ ...lake, tilesUrl: lake.tilesUrl }],
  );
}
