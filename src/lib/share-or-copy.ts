export type ShareStatus = { kind: "copied" } | { kind: "manual"; url: string } | null;

async function copy(url: string): Promise<ShareStatus> {
  try {
    await navigator.clipboard.writeText(url);
    return { kind: "copied" };
  } catch {
    return { kind: "manual", url };
  }
}

/** Opens the system share sheet, or copies the link; the last resort is to show it to copy by hand. */
export async function shareOrCopy(title: string, url: string): Promise<ShareStatus> {
  if (!("share" in navigator)) return copy(url);
  try {
    await navigator.share({ title, url });
    return null;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return null;
    return copy(url);
  }
}
