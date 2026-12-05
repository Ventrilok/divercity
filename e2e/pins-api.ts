import type { APIRequestContext } from "@playwright/test";
import type { DepthSource, PinType } from "../src/data/pin-row";
import { lv95ToWgs84, type Lv95 } from "../src/lib/coords";
import { ewktPoint } from "../src/lib/ewkb";
import { supabaseEnv } from "./supabase";

export type TestPin = {
  name: string;
  type: PinType;
  at: Lv95;
  depthM?: number;
  depthSource?: DepthSource;
  note?: string;
};

function headers(token: string) {
  return { apikey: supabaseEnv().publishableKey, Authorization: `Bearer ${token}` };
}

function firstId(rows: unknown): string | null {
  if (!Array.isArray(rows)) return null;
  const first: unknown = rows[0];
  if (typeof first !== "object" || first === null || !("id" in first)) return null;
  return typeof first.id === "string" ? first.id : null;
}

export async function createPinAs(
  request: APIRequestContext,
  token: string,
  pin: TestPin,
): Promise<string> {
  const response = await request.post(`${supabaseEnv().url}/rest/v1/pins`, {
    headers: { ...headers(token), Prefer: "return=representation" },
    data: {
      site_id: "boudry",
      name: pin.name,
      type: pin.type,
      geom: ewktPoint(lv95ToWgs84(pin.at)),
      depth_m: pin.depthM ?? null,
      depth_source: pin.depthSource ?? null,
      note: pin.note ?? "",
    },
  });
  if (!response.ok()) {
    throw new Error(`Pin creation failed: ${response.status()} ${await response.text()}`);
  }
  const id = firstId(await response.json());
  if (!id) throw new Error("Pin creation returned no id");
  return id;
}

// Soft delete, filtered on deleted_at so a pin already deleted is left alone.
export async function removePinAs(
  request: APIRequestContext,
  token: string,
  id: string,
): Promise<void> {
  const response = await request.patch(
    `${supabaseEnv().url}/rest/v1/pins?id=eq.${id}&deleted_at=is.null`,
    { headers: headers(token), data: { deleted_at: new Date().toISOString() } },
  );
  if (!response.ok()) throw new Error(`Pin removal failed: ${response.status()}`);
}
