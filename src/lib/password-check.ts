/** Same length as `minimum_password_length` in supabase/config.jsonc. */
export const PASSWORD_MIN_LENGTH = 8;

/** "pending" while the diver may still be typing: nothing is wrong yet. */
export type CheckState = "pending" | "met" | "unmet";

/** `left`: the diver has left the field once, so what is missing is now a mistake. */
export function lengthCheck(password: string, left: boolean): CheckState {
  if (password.length >= PASSWORD_MIN_LENGTH) return "met";
  return left && password !== "" ? "unmet" : "pending";
}

export function matchCheck(password: string, again: string, left: boolean): CheckState {
  if (again === "") return "pending";
  if (password === again) return "met";
  return left ? "unmet" : "pending";
}
