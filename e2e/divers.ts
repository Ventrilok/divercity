import { request, type Browser, type Page, type TestInfo } from "@playwright/test";

export type Size = "phone" | "tablet" | "desktop";
// "a" does the gestures on screen. "b" to "f" create pins through the API: one account may write 60 times per
// 10 minutes, and one size's run writes about five times that, so the spec files are split between them. "a", "d" and "f"
// are nearly full: a new scenario that writes pins takes "b", "c" or "e".
export type Role = "a" | "b" | "c" | "d" | "e" | "f";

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

export function sizeOf(testInfo: Pick<TestInfo, "project">): Size {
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

export function tokenOf(value: string): string | null {
  const session: unknown = JSON.parse(value);
  const token = isRecord(session) ? session["access_token"] : null;
  return typeof token === "string" ? token : null;
}

const DIVER_KEY = "e2e-diver";

// Every localStorage entry of a saved browser state, or null when there is no file yet.
async function readStorage(file: string): Promise<{ name: string; value: string }[] | null> {
  const context = await request.newContext({ storageState: file }).catch(() => null);
  if (!context) return null;
  const state = await context.storageState();
  await context.dispose();
  return state.origins.flatMap((origin) => origin.localStorage);
}

// The saved session of a diver, or null when there is no file yet.
export async function readDiverSession(file: string): Promise<{ token: string } | null> {
  for (const { name, value } of (await readStorage(file)) ?? []) {
    const token = name.endsWith("-auth-token") ? tokenOf(value) : null;
    if (token) return { token };
  }
  return null;
}

// The setup project saves the diver's credentials in the same file as its session, under a key the site ignores.
export async function saveDiver(page: Page, diver: Diver): Promise<void> {
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [
    DIVER_KEY,
    JSON.stringify(diver),
  ] as const);
}

export async function readDiver(size: Size, role: Role): Promise<Diver> {
  const stored = (await readStorage(diverStateFile(size, role)))?.find(
    ({ name }) => name === DIVER_KEY,
  );
  const diver = stored ? parseJson(stored.value) : null;
  if (isDiver(diver)) return diver;
  throw new Error(`No diver in ${diverStateFile(size, role)}: run the setup project`);
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function isDiver(value: unknown): value is Diver {
  return (
    isRecord(value) &&
    typeof value["email"] === "string" &&
    typeof value["password"] === "string" &&
    typeof value["displayName"] === "string"
  );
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
