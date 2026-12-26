import { test as base } from "@playwright/test";
import { diverStateFile, readDiverSession, sizeOf } from "./divers";
import { createPinAs, removePinAs, type TestPin } from "./pins-api";
import { createSiteAs, removeSiteAs } from "./sites-api";
import { TEST_SITE } from "./spots";

export type TestPins = {
  create: (token: string, pin: TestPin) => Promise<string>;
  track: (token: string, id: string) => void;
};

export type TestSites = {
  create: (token: string, site: Parameters<typeof createSiteAs>[2]) => Promise<string>;
  track: (token: string, id: string) => void;
};

type Made = { token: string; id: string };

// Removes everything a test made, after a failure or a timeout too, and reports every cleanup that failed.
async function removeAll(made: Made[], remove: (made: Made) => Promise<void>, what: string) {
  const errors: unknown[] = [];
  for (const one of made) await remove(one).catch((error: unknown) => errors.push(error));
  if (errors.length > 0) throw new AggregateError(errors, `Test ${what} cleanup failed`);
}

// Pins and sites a test creates are removed when it ends, after a failure or a timeout too. A pin lies within 1 km
// of its site's entry: the pins that name no site go on a test site, never on a site some diver can move.
export const test = base.extend<
  { testPins: TestPins; testSites: TestSites },
  { testSiteId: string }
>({
  // One test site per worker, made by diver c, as each change to a site counts towards its diver's 60 per
  // 10 minutes and a whole run of a size shares its divers. Removed once the worker's tests, and their pins, are done.
  testSiteId: [
    async ({ playwright }, use, workerInfo) => {
      const size = sizeOf(workerInfo);
      const session = await readDiverSession(diverStateFile(size, "c"));
      if (!session) throw new Error("No session for diver c: run the setup project");
      const request = await playwright.request.newContext();
      const name = `Essais ${workerInfo.workerIndex} ${size} ${Date.now()}`;
      const id = await createSiteAs(request, session.token, { name, at: TEST_SITE });
      await use(id);
      await removeSiteAs(request, session.token, id);
      await request.dispose();
    },
    { scope: "worker" },
  ],
  testPins: async ({ request, testSiteId }, use) => {
    const made: Made[] = [];
    await use({
      create: async (token, pin) => {
        const id = await createPinAs(request, token, { ...pin, siteId: pin.siteId ?? testSiteId });
        made.push({ token, id });
        return id;
      },
      track: (token, id) => {
        made.push({ token, id });
      },
    });
    await removeAll(made, ({ token, id }) => removePinAs(request, token, id), "pin");
  },
  testSites: async ({ request }, use) => {
    const made: Made[] = [];
    await use({
      create: async (token, site) => {
        const id = await createSiteAs(request, token, site);
        made.push({ token, id });
        return id;
      },
      track: (token, id) => {
        made.push({ token, id });
      },
    });
    await removeAll(made, ({ token, id }) => removeSiteAs(request, token, id), "site");
  },
});

export { expect } from "@playwright/test";
