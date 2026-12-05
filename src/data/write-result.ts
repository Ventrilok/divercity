export type WriteFailure = "conflict" | "refused" | "limited" | "signed-out" | "failed";
export type WriteResult = { status: "saved"; id: string } | { status: WriteFailure };

type Answer = {
  error: { code: string } | null;
  status: number;
  rows: readonly { id: string }[] | null;
};

const HTTP_UNAUTHORIZED = 401;

/** Sorts what the API answered to a write: saved, or the reason it was not. */
export function writeResult({ error, status, rows }: Answer): WriteResult {
  if (status === HTTP_UNAUTHORIZED) return { status: "signed-out" };
  if (error) {
    if (error.code === "23514") return { status: "refused" };
    if (error.code === "PT429") return { status: "limited" };
    if (error.code === "42501") return { status: "signed-out" };
    return { status: "failed" };
  }
  const row = rows?.[0];
  return row ? { status: "saved", id: row.id } : { status: "conflict" };
}
