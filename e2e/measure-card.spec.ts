import type { Locator, Page } from "@playwright/test";
import { de } from "../src/i18n/de";
import { en } from "../src/i18n/en";
import { fr } from "../src/i18n/fr";
import { expect, test } from "./fixtures";
import { expectClearOfMapCorners } from "./layout";
import { tapInView, viewAt, viewLink } from "./pointer";
import { MEASURE } from "./spots";
import { expectSupabaseRunning } from "./supabase";

const AT = viewAt(MEASURE.centre, 17);

test.beforeEach(async ({ request }) => {
  await expectSupabaseRunning(request);
});

async function openMeasure(page: Page, texts = fr): Promise<Locator> {
  await page.goto(viewLink(AT));
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: texts.measure.start }).click();
  return page.getByRole("region", { name: texts.measure.label });
}

async function measureBetweenEnds(page: Page) {
  await tapInView(page, MEASURE.a, AT);
  await tapInView(page, MEASURE.b, AT);
}

/** How far the arrow is turned on screen, in [0, 360). */
async function turnOf(arrow: Locator): Promise<number> {
  const turned = /rotate\((-?[\d.]+)/.exec((await arrow.getAttribute("transform")) ?? "");
  return (Number(turned?.[1]) + 360) % 360;
}

/** The direction of the line on screen, from its first end to its second, in [0, 360) from the top. */
async function lineTurn(page: Page): Promise<number> {
  const [from, to] = await page.locator(".measure-point").evaluateAll((ends) =>
    ends.map((end) => {
      const { x, y } = end.getBoundingClientRect();
      return { x, y };
    }),
  );
  if (!from || !to) throw new Error("The line has two ends");
  return ((Math.atan2(to.x - from.x, from.y - to.y) * 180) / Math.PI + 360) % 360;
}

for (const colorScheme of ["light", "dark"] as const) {
  test(`is dark in the ${colorScheme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    const card = await openMeasure(page);
    await expect(card).toHaveCSS("background-color", "rgb(23, 27, 31)");
    await expect(card).toHaveCSS("color", "rgb(255, 255, 255)");
    await measureBetweenEnds(page);
    const number = (way: string) => card.locator(`[data-way="${way}"] .number`);
    await expect(number("out")).toHaveCSS("color", "rgb(255, 138, 51)");
    await expect(number("back")).toHaveCSS("color", "rgb(139, 227, 242)");
  });
}

test("shows the depth and the position only while choosing the points", async ({ page }) => {
  const card = await openMeasure(page);
  const depth = card.locator(".depth-readout-value");
  await expect(card).toContainText(fr.measure.from);
  await expect(depth).toHaveCount(0);
  await tapInView(page, MEASURE.a, AT);
  await expect(card).toContainText(fr.measure.to);
  await expect(depth).toHaveText(/\d m$/);
  await expect(card.locator(".depth-readout-position")).toBeVisible();
  await expect(page.locator(".tap-marker")).toHaveCount(0);
  await tapInView(page, MEASURE.b, AT);
  await expect(card.locator(".measure-figures")).toBeVisible();
  await expect(depth).toHaveCount(0);
});

test("announces the measure in full", async ({ page }) => {
  const card = await openMeasure(page);
  await measureBetweenEnds(page);
  const spoken = card.locator("[aria-live]");
  await expect(spoken).toContainText(/Cap magnétique \d+°, retour \d+°/);
  await expect(spoken).toContainText(/\d+ m en suivant le fond/);
  await expect(card.locator('[data-way="out"]')).toHaveAttribute("title", /^Cap magnétique/);
});

test("shows the straight distance and the headings while the bottom is read", async ({ page }) => {
  const card = await openMeasure(page);
  // The first depth read asks for its tile, which never comes.
  await page.route(/depth\.pmtiles/, () => new Promise(() => {}));
  await measureBetweenEnds(page);
  await expect(card.locator('[data-way="out"] .number')).toHaveText(/^\d+°$/);
  await expect(card.locator(".measure-figures .number").first()).toHaveText(/^\d+ m$/);
  await expect(card.locator(".measure-figures .number").nth(1)).toHaveText("…");
  await expect(card.locator(".measure-end .number")).toHaveText(["…", "…"]);
  await expect(card.locator("[aria-live]")).toContainText(fr.measure.alongBottomReading);
});

test("says when the points are too close for a heading", async ({ page }) => {
  const card = await openMeasure(page);
  await tapInView(page, MEASURE.a, AT);
  // Two touches closer than this are read as a double tap, which zooms instead of clicking.
  await page.waitForTimeout(500);
  await tapInView(page, MEASURE.a, AT);
  await expect(card.locator(".measure-figures")).toContainText(fr.measure.tooClose);
  await expect(card.locator("[data-way]")).toHaveCount(0);
});

test("keeps the arrows parallel to the line on a turned map", async ({ page }) => {
  const card = await openMeasure(page);
  await measureBetweenEnds(page);
  const out = card.locator('[data-way="out"] g');
  const back = card.locator('[data-way="back"] g');
  const before = await turnOf(out);
  expect(Math.abs(before - (await lineTurn(page)))).toBeLessThan(2);

  await page.locator(".maplibregl-canvas").focus();
  await page.keyboard.press("Shift+ArrowRight");
  await expect.poll(async () => Math.abs((await turnOf(out)) - before)).toBeGreaterThan(5);
  await expect
    .poll(async () => Math.abs((await turnOf(out)) - (await lineTurn(page))))
    .toBeLessThan(2);
  // Read again until the map stands still: the two arrows are read one after the other.
  await expect
    .poll(async () => ((await turnOf(back)) - (await turnOf(out)) + 360) % 360)
    .toBeCloseTo(180, 5);
});

for (const [language, texts] of Object.entries({ fr, de, en })) {
  test.describe(`in ${language}`, () => {
    test.use({ locale: `${language}-CH` });

    test("fits the card, clear of the tools, at every size", async ({ page }) => {
      const card = await openMeasure(page, texts as typeof fr);
      await measureBetweenEnds(page);
      await expect(card.locator(".measure-figures")).toContainText(texts.measure.headingBack);
      for (const width of [360, 390, 640, 820, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        await expectClearOfMapCorners(page, card);
        const cut = await card.evaluate((element) => {
          const edge = element.getBoundingClientRect();
          return [...element.querySelectorAll(".measure-label, .number, .icon-button")]
            .filter((part) => {
              const box = part.getBoundingClientRect();
              return box.left < edge.left || box.right > edge.right;
            })
            .map((part) => part.textContent);
        });
        expect(cut, `cut at ${width} px`).toEqual([]);
      }
    });
  });
}
