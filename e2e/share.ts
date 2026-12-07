import type { Page } from "@playwright/test";

// The phones and the tablet have a share sheet: it records what it is handed. The desktop copies.
export async function catchShare(page: Page, copies: boolean): Promise<void> {
  if (copies) {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.addInitScript(() => Reflect.deleteProperty(Navigator.prototype, "share"));
    return;
  }
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: (data: unknown) => Promise.resolve(Reflect.set(window, "shared", data)),
    });
  });
}
