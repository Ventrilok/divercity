import { expect, test } from "./fixtures";

// Temporary: proves the trace, the summary and the colour of the check on GitHub, then goes away.
test("proof | « second try » `passes`", async ({ page }, testInfo) => {
  await page.goto("/about");
  expect(testInfo.retry).toBe(1);
});

test("proof always fails on tablet", async ({ page }, testInfo) => {
  await page.goto("/about");
  expect(testInfo.project.name).not.toBe("tablet");
});
