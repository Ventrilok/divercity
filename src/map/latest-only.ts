export const STALE = Symbol("stale");

/** Of overlapping reads, only the newest counts: an older one that ends later resolves to `STALE`. */
export function latestOnly<T>(): (work: Promise<T>) => Promise<T | typeof STALE> {
  let newest = 0;
  return async (work) => {
    newest += 1;
    const mine = newest;
    const value = await work;
    return mine === newest ? value : STALE;
  };
}
