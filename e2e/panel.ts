import type { Page } from "@playwright/test";

// Opens the pins panel where it can be closed: on desktop it is always open and has no toggle.
export async function openPanel(page: Page): Promise<void> {
  const toggle = page.locator(".pins-toggle");
  if ((await toggle.isVisible()) && (await toggle.getAttribute("aria-expanded")) === "false") {
    await toggle.click();
  }
}
