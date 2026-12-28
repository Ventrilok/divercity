export type WriteFailure =
  | "conflict"
  | "refused"
  | "limited"
  | "taken"
  | "in-use"
  /** A site's chosen water body was removed meanwhile. */
  | "unknown-lake"
  | "stranded"
  | "signed-out"
  | "failed";
export type Failure =
  | { status: Exclude<WriteFailure, "stranded"> }
  /** A site's new entry would leave this many of its pins more than 1 km away. */
  | { status: "stranded"; pins: number };
/** Saved, with the written row: a site's id, or a whole pin. */
export type WriteResult<Row = { id: string }> = { status: "saved"; row: Row } | Failure;

type Answer<Row> = {
  error: { code: string; details?: string } | null;
  status: number;
  rows: readonly Row[] | null;
};

const HTTP_UNAUTHORIZED = 401;

// The database's error codes: check, unique and foreign key violations, the write limit, a refused right.
const FAILURE_OF_CODE = new Map<string, Exclude<WriteFailure, "stranded">>([
  ["23514", "refused"],
  ["23505", "taken"],
  ["23503", "in-use"],
  ["PT429", "limited"],
  ["42501", "signed-out"],
]);

/** Sorts what the API answered to a write: saved, or the reason it was not. */
export function writeResult<Row>({ error, status, rows }: Answer<Row>): WriteResult<Row> {
  if (status === HTTP_UNAUTHORIZED) return { status: "signed-out" };
  if (error) {
    // Our own code, raised by stamp_site with the number of pins as its detail.
    if (error.code === "DC001") return { status: "stranded", pins: Number(error.details) };
    return { status: FAILURE_OF_CODE.get(error.code) ?? "failed" };
  }
  const row = rows?.[0];
  return row ? { status: "saved", row } : { status: "conflict" };
}
