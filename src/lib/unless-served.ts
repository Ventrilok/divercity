type Request = { key: number };

/**
 * The request still to serve once the map has moved to `served`: one made meanwhile, such as by « Déplacer » pressed as
 * the map opens, waits for its turn. Both come from the same owner, as each owner numbers its own requests.
 */
export function unlessServed<T extends Request>(current: T | null, served: T | null): T | null {
  return current?.key === served?.key ? null : current;
}
