import { supabase } from "./supabase";

const UNIQUE_VIOLATION = "23505";
const CHECK_VIOLATION = "23514";

export async function saveDisplayName(
  userId: string,
  displayName: string,
): Promise<"saved" | "taken" | "invalid" | "failed"> {
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: displayName })
    .eq("id", userId);
  if (!error) return "saved";
  if (error.code === UNIQUE_VIOLATION) return "taken";
  if (error.code === CHECK_VIOLATION) return "invalid";
  return "failed";
}

export async function getDisplayName(userId: string): Promise<string | null> {
  const { data } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", userId)
    .maybeSingle();
  return data?.display_name ?? null;
}
