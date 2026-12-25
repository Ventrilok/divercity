import { test as setup } from "@playwright/test";
import { diverStateFile, newDiver, saveDiver, readDiverSession, sizeOf, type Role } from "./divers";
import { removeStaleTestPins } from "./pins-api";
import { removeStaleTestSites } from "./sites-api";
import { signUp } from "./session";

for (const role of ["a", "b", "c", "d", "e", "f"] satisfies Role[]) {
  setup(`signs in diver ${role}`, async ({ browser }, testInfo) => {
    const size = sizeOf(testInfo);
    const file = diverStateFile(size, role);
    // A new account every run: two runs back to back must not share one account's write window.
    const context = await browser.newContext(testInfo.project.use);
    const page = await context.newPage();
    const diver = newDiver(`${role}-${size}`);
    await signUp(page, diver);
    await saveDiver(page, diver);
    await context.storageState({ path: file });
    await context.close();
  });
}

setup("removes leftover test pins and sites", async ({ request }, testInfo) => {
  const size = sizeOf(testInfo);
  const session = await readDiverSession(diverStateFile(size, "a"));
  if (!session) throw new Error("No session for diver a: sign-in must run first");
  await removeStaleTestPins(request, session.token, size);
  await removeStaleTestSites(request, session.token, size);
});
