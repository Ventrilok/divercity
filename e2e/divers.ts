import { request, type Browser, type Page, type TestInfo } from "@playwright/test";

export type Size = "phone" | "tablet" | "desktop";
// "a" does the gestures on screen. "b" and "c" create pins through the API: one account may write 60 times per
// 10 minutes, and the suite writes more than that, so the spec files are split between the two.
export type Role = "a" | "b" | "c";

export const TEST_PASSWORD = "e2e-plongee-2026";

export type Diver = { email: string; password: string; displayName: string };

const MAX_NAME_LENGTH = 30;

// A diver nobody has signed up yet: the pseudonym is unique per call, the address follows it.
export function newDiver(tag: string): Diver {
  const displayName = `${tag}-${Date.now()}`;
  if ([...displayName].length > MAX_NAME_LENGTH) {
    throw new Error(`Pseudonym too long (${MAX_NAME_LENGTH} at most): ${displayName}`);
  }
  return { email: `${displayName}@example.test`, password: TEST_PASSWORD, displayName };
}

export function sizeOf(testInfo: TestInfo): Size {
  const name = testInfo.project.name.replace(/^setup-/, "");
  if (name === "phone" || name === "tablet" || name === "desktop") return name;
  throw new Error(`Unknown project: ${testInfo.project.name}`);
}

export function diverStateFile(size: Size, role: Role): string {
  return `e2e/.auth/${size}-${role}.json`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function tokenOf(value: string): string | null {
  const session: unknown = JSON.parse(value);
  const token = isRecord(session) ? session["access_token"] : null;
  return typeof token === "string" ? token : null;
}

// The saved session of a diver, or null when there is no file yet.
export async function readDiverSession(file: string): Promise<{ token: string } | null> {
  const context = await request.newContext({ storageState: file }).catch(() => null);
  if (!context) return null;
  const state = await context.storageState();
  await context.dispose();
  for (const origin of state.origins) {
    for (const { name, value } of origin.localStorage) {
      const token = name.endsWith("-auth-token") ? tokenOf(value) : null;
      if (token) return { token };
    }
  }
  return null;
}

// Same screen as the project, signed in as the prepared diver. Close it, never sign out: the session is shared.
export async function openAsDiver(
  browser: Browser,
  testInfo: TestInfo,
  role: Role,
): Promise<{ page: Page; token: string; close: () => Promise<void> }> {
  const { viewport, isMobile, hasTouch, baseURL } = testInfo.project.use;
  const file = diverStateFile(sizeOf(testInfo), role);
  const session = await readDiverSession(file);
  if (!session) throw new Error(`No session in ${file}: run the setup project`);
  const context = await browser.newContext({
    baseURL,
    viewport,
    isMobile,
    hasTouch,
    storageState: file,
  });
  return {
    page: await context.newPage(),
    token: session.token,
    close: () => context.close(),
  };
}
