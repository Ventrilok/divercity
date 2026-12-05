import { zurichDay } from "../lib/format";

export function exportFileName(siteId: string, now: Date, extension: "csv" | "geojson"): string {
  return `divercity-${siteId}-${zurichDay(now)}.${extension}`;
}

export function downloadFile(content: string, mimeType: string, fileName: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  // Safari starts the download after the click returns: the address must outlive it.
  setTimeout(() => URL.revokeObjectURL(url), 40_000);
}
