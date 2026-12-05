import { describe, expect, it } from "vitest";
import { hasSignInLinkError } from "./link-error";

describe("hasSignInLinkError", () => {
  it("detects an expired or already used sign-in link", () => {
    const hash =
      "#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired";
    expect(hasSignInLinkError(hash)).toBe(true);
  });

  it("ignores a valid sign-in link", () => {
    expect(hasSignInLinkError("#access_token=abc&type=magiclink")).toBe(false);
  });

  it("ignores an empty fragment", () => {
    expect(hasSignInLinkError("")).toBe(false);
  });
});
