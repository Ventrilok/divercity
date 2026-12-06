import { describe, expect, it } from "vitest";
import { isPasswordRecoveryLink } from "./recovery-link";

describe("isPasswordRecoveryLink", () => {
  it("recognises the link of a password reset", () => {
    expect(isPasswordRecoveryLink("#access_token=x&refresh_token=y&type=recovery")).toBe(true);
  });

  it("ignores other links", () => {
    expect(isPasswordRecoveryLink("#access_token=x&type=signup")).toBe(false);
    expect(isPasswordRecoveryLink("")).toBe(false);
  });

  it("ignores a recovery link that came back with an error", () => {
    expect(
      isPasswordRecoveryLink("#error=access_denied&error_code=otp_expired&type=recovery"),
    ).toBe(false);
  });
});
