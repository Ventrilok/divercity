import type { Locator, Page } from "@playwright/test";
import { fr } from "../src/i18n/fr";
import { openAsDiver, sizeOf } from "./divers";
import { expect, test } from "./fixtures";
import { chooseAdd, startPlacement } from "./placement";
import { viewAt, viewLink } from "./pointer";
import { SPOTS } from "./spots";
import { expectReadyAsDiver } from "./session";
import { expectSupabaseRunning } from "./supabase";

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

const SMALLEST = { width: 320, height: 568 };
const formOf = (page: Page) => page.locator(".pin-editor");
const saveOf = (page: Page) => formOf(page).getByRole("button", { name: fr.editor.save });

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("Missing box");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
}

// « Annuler » then « Enregistrer », side by side and wholly in the panel, wherever the fields are scrolled to.
async function expectFootInSight(page: Page): Promise<void> {
  const cancel = formOf(page).getByRole("button", { name: fr.editor.cancel, exact: true });
  for (const to of [0, 10_000]) {
    await page.locator(".pin-fields").evaluate((fields, top) => fields.scrollTo(0, top), to);
    // Read again if the page was still taking a new size between two reads.
    await expect(async () => {
      const panel = await boxOf(page.locator(".pins-panel"));
      const [left, right] = [await boxOf(cancel), await boxOf(saveOf(page))];
      expect(left.right).toBeLessThanOrEqual(right.x);
      expect(left.y).toBeCloseTo(right.y, 0);
      expect(left.y).toBeGreaterThanOrEqual(panel.y);
      expect(left.bottom).toBeLessThanOrEqual(panel.bottom);
      expect(right.right).toBeLessThanOrEqual(panel.right);
    }).toPass({ timeout: 5_000 });
  }
}

// Every field the keyboard reaches ends above the foot. Gives how many there were.
async function tabThroughFields(page: Page): Promise<number> {
  await formOf(page).getByRole("heading", { level: 3 }).focus();
  for (let fields = 0; fields < 15; fields += 1) {
    await page.keyboard.press("Tab");
    const focused = page.locator(".pin-fields :focus");
    if ((await focused.count()) === 0) return fields;
    await expect
      .poll(async () => {
        const foot = await boxOf(page.locator(".pin-foot"));
        return (await boxOf(focused)).bottom - foot.y;
      })
      .toBeLessThanOrEqual(1);
  }
  throw new Error("Tab never left the fields");
}

test("keeps « Annuler » and « Enregistrer » in sight in a pin's form", async ({
  browser,
}, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(viewLink(viewAt(SPOTS.depthTap[sizeOf(testInfo)], 16)));
    await startPlacement(page);
    await expectFootInSight(page);
    expect(await tabThroughFields(page)).toBeGreaterThanOrEqual(7);
    await page.setViewportSize(SMALLEST);
    await expectFootInSight(page);
    expect(await tabThroughFields(page)).toBeGreaterThanOrEqual(7);
  } finally {
    await diver.close();
  }
});

test("keeps the foot of a site's form in sight, with the message of a failed save", async ({
  browser,
}, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.route("**/rest/v1/sites*", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({ status: 500, json: { message: "unavailable" } })
        : route.continue(),
    );
    await page.goto(viewLink(viewAt(SPOTS.depthTap[sizeOf(testInfo)], 16)));
    await expectReadyAsDiver(page);
    await chooseAdd(page, fr.add.site);
    await formOf(page).getByLabel(fr.sites.name).fill("Site refusé");
    await expectFootInSight(page);
    await saveOf(page).click();

    const message = formOf(page).getByRole("alert");
    await expect(message).toHaveText(fr.sites.failed);
    for (const size of [page.viewportSize(), SMALLEST]) {
      if (size) await page.setViewportSize(size);
      await expectFootInSight(page);
      await expect(message).toBeInViewport();
      expect((await boxOf(message)).bottom).toBeLessThanOrEqual((await boxOf(saveOf(page))).y);
    }
  } finally {
    await diver.close();
  }
});

test("hides the phone's tabs while a pin's or a site's form is open", async ({
  browser,
}, testInfo) => {
  test.skip(sizeOf(testInfo) !== "phone", "Phone only");
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  const tabs = page.locator(".tab-bar");
  try {
    await page.goto(viewLink(viewAt(SPOTS.depthTap[sizeOf(testInfo)], 16)));
    await expectReadyAsDiver(page);
    for (const choice of [fr.add.pin, fr.add.site]) {
      await expect(tabs).toBeVisible();
      await chooseAdd(page, choice);
      await expect(formOf(page)).toBeVisible();
      await expect(tabs).toBeHidden();
      await expect(page.getByRole("combobox", { name: fr.search.label })).toBeVisible();
      await expect(page.locator(".maplibregl-canvas")).toBeVisible();
      await formOf(page).getByRole("button", { name: fr.editor.cancel, exact: true }).click();
      await expect(tabs).toBeVisible();
    }
  } finally {
    await diver.close();
  }
});

test("offers the depth's source as one choice of two buttons", async ({ browser }, testInfo) => {
  const diver = await openAsDiver(browser, testInfo, "a");
  const { page } = diver;
  try {
    await page.goto(viewLink(viewAt(SPOTS.depthTap[sizeOf(testInfo)], 16)));
    await startPlacement(page);
    const group = page.getByRole("group", { name: fr.editor.depthSource });
    await expect(group.getByRole("radio")).toHaveCount(2);
    const measured = group.getByRole("radio", { name: fr.editor.measured });
    const model = group.getByRole("radio", { name: fr.editor.model });
    await expect(model).toBeChecked();
    expect(
      await page
        .locator(".pin-source", { hasText: fr.editor.model })
        .evaluate((button) => getComputedStyle(button).backgroundColor),
    ).toBe("rgb(17, 17, 17)");

    const [first, second] = [await boxOf(measured), await boxOf(model)];
    expect(first.right).toBeLessThanOrEqual(second.x + 1);
    expect(first.y).toBeCloseTo(second.y, 0);
    expect(first.height).toBeGreaterThanOrEqual(44);

    await model.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(measured).toBeChecked();
    await expect(measured).toBeFocused();

    // On the narrowest phone both buttons stay whole inside the form, side by side or one above the other.
    await page.setViewportSize(SMALLEST);
    const choices = page.locator(".pin-source-choices");
    await expect(async () => {
      const [outer, a, b] = [await boxOf(choices), await boxOf(measured), await boxOf(model)];
      for (const button of [a, b]) expect(button.right).toBeLessThanOrEqual(outer.right + 1);
      expect(a.right <= b.x + 1 || a.bottom <= b.y + 1).toBe(true);
    }).toPass();
  } finally {
    await diver.close();
  }
});
