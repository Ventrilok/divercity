import { expect, test, type Page } from "@playwright/test";
import { expectSupabaseRunning, supabaseEnv } from "./supabase";

type Answer = { status: number; body: unknown };

// Sends the request from the page with the apikey header, as supabase-js does.
function ask(page: Page, method: string, path: string, body?: object): Promise<Answer> {
  const { url, publishableKey } = supabaseEnv();
  return page.evaluate(
    async (call) => {
      const response = await fetch(`${call.url}/rest/v1/${call.path}`, {
        method: call.method,
        headers: { apikey: call.publishableKey, "Content-Type": "application/json" },
        body: call.body ? JSON.stringify(call.body) : undefined,
      });
      const text = await response.text();
      return { status: response.status, body: text ? JSON.parse(text) : null };
    },
    { url, publishableKey, method, path, body },
  );
}

const SOME_PIN_ID = "00000000-0000-0000-0000-000000000001";

test.beforeEach(async ({ page, request }) => {
  await expectSupabaseRunning(request);
  await page.goto("/");
});

test("lets a visitor read the dive site and the pins", async ({ page }) => {
  const sites = await ask(page, "GET", "sites?select=id&id=eq.boudry");
  expect(sites).toEqual({ status: 200, body: [{ id: "boudry" }] });

  const pins = await ask(page, "GET", "pins?select=id");
  expect(pins.status).toBe(200);
  expect(Array.isArray(pins.body)).toBe(true);
});

test("refuses every write from a visitor", async ({ page }) => {
  const pin = { site_id: "boudry", name: "Intruder", type: "other" };
  const refusals = [
    await ask(page, "POST", "pins", pin),
    await ask(page, "PATCH", `pins?id=eq.${SOME_PIN_ID}`, { name: "Changed" }),
    await ask(page, "DELETE", `pins?id=eq.${SOME_PIN_ID}`),
    await ask(page, "POST", "sites", { id: "intruder", name: "Intruder" }),
    await ask(page, "GET", "pin_revisions?select=id"),
  ];
  expect(refusals.map((answer) => answer.status)).toEqual([401, 401, 401, 401, 401]);
});
