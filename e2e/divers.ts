import { request, type Browser, type Page, type TestInfo } from "@playwright/test";

export type Size = "phone" | "tablet" | "desktop";
export type Role = "a" | "b";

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

function issuedAtMs(token: string): number {
  const payload: unknown = JSON.parse(
    atob((token.split(".")[1] ?? "").replace(/-/g, "+").replace(/_/g, "/")),
  );
  const issuedAtS = isRecord(payload) ? payload["iat"] : null;
  if (typeof issuedAtS !== "number") throw new Error("The access token has no issue date");
  return issuedAtS * 1000;
}

// The saved session of a diver, or null when there is no file yet.
export async function readDiverSession(
  file: string,
): Promise<{ token: string; issuedAtMs: number } | null> {
  const context = await request.newContext({ storageState: file }).catch(() => null);
  if (!context) return null;
  const state = await context.storageState();
  await context.dispose();
  for (const origin of state.origins) {
    for (const { name, value } of origin.localStorage) {
      const token = name.endsWith("-auth-token") ? tokenOf(value) : null;
      if (token) return { token, issuedAtMs: issuedAtMs(token) };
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
