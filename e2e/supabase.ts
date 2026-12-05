import { expect, type APIRequestContext } from "@playwright/test";
import { loadEnv } from "vite";

const MISSING_STACK =
  "Base locale absente : lancez « supabase start », puis copiez .env.example vers .env.local.";

type SupabaseEnv = { url: string; publishableKey: string };

// Same source as the site build, so the test talks to the stack the site was built for.
function readSupabaseEnv(): SupabaseEnv | null {
  const env = loadEnv("production", ".", "VITE_");
  const url = env["VITE_SUPABASE_URL"];
  const publishableKey = env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  return url && publishableKey ? { url, publishableKey } : null;
}

export function supabaseEnv(): SupabaseEnv {
  const env = readSupabaseEnv();
  if (!env) throw new Error(MISSING_STACK);
  return env;
}

export async function expectSupabaseRunning(request: APIRequestContext): Promise<void> {
  const env = readSupabaseEnv();
  expect(env, MISSING_STACK).not.toBeNull();
  if (!env) return;
  const response = await request
    .get(`${env.url}/rest/v1/sites?select=id&limit=1`, { headers: { apikey: env.publishableKey } })
    .catch(() => null);
  expect(response?.ok(), MISSING_STACK).toBe(true);
}
