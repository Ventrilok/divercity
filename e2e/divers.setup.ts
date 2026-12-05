import { test as setup } from "@playwright/test";
import { diverStateFile, readDiverSession, sizeOf, type Role } from "./divers";
import { removeStaleTestPins } from "./pins-api";
import { signIn } from "./session";

const MAX_AGE_MS = 15 * 60 * 1000;

async function isFresh(file: string): Promise<boolean> {
  const session = await readDiverSession(file);
  return session !== null && Date.now() - session.issuedAtMs < MAX_AGE_MS;
}

for (const role of ["a", "b"] satisfies Role[]) {
  setup(`signs in diver ${role}`, async ({ browser }, testInfo) => {
    const size = sizeOf(testInfo);
    const file = diverStateFile(size, role);
    if (await isFresh(file)) return;
    const context = await browser.newContext(testInfo.project.use);
    const page = await context.newPage();
    await signIn(page, `diver-${role}-${size}-${Date.now()}@example.test`);
    await context.storageState({ path: file });
    await context.close();
  });
}

setup("removes leftover test pins", async ({ request }, testInfo) => {
  const size = sizeOf(testInfo);
  const session = await readDiverSession(diverStateFile(size, "a"));
  if (!session) throw new Error("No session for diver a: sign-in must run first");
  await removeStaleTestPins(request, session.token, size);
});
