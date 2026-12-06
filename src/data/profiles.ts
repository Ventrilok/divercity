import { supabase } from "./supabase";

const UNIQUE_VIOLATION = "23505";
const CHECK_VIOLATION = "23514";

export async function saveDisplayName(
  userId: string,
  displayName: string,
): Promise<"saved" | "taken" | "invalid" | "failed"> {
  const { data, error } = await supabase
    .from("profiles")
    .update({ display_name: displayName })
    .eq("id", userId)
    .select("id");
  if (error?.code === UNIQUE_VIOLATION) return "taken";
  if (error?.code === CHECK_VIOLATION) return "invalid";
  if (error) return "failed";
  // No row back means nothing was renamed, for instance when the session no longer matches the account.
  return data.length === 1 ? "saved" : "failed";
}

export async function getDisplayName(userId: string): Promise<string | null> {
  const { data } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", userId)
    .maybeSingle();
  return data?.display_name ?? null;
}

// `null` when the answer cannot be read.
export async function isDisplayNameTaken(displayName: string): Promise<boolean | null> {
  const { data, error } = await supabase.rpc("display_name_taken", { candidate: displayName });
  return error ? null : data;
}
