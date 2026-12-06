import { describe, expect, it } from "vitest";
import { authFailure, isNewUserRefusal } from "./auth-result";

describe("authFailure", () => {
  it("tells a too weak password", () => {
    expect(authFailure({ code: "weak_password", status: 422 })).toBe("weak-password");
  });

  it("tells wrong credentials and an unconfirmed address", () => {
    expect(authFailure({ code: "invalid_credentials", status: 400 })).toBe("wrong-credentials");
    expect(authFailure({ code: "email_not_confirmed", status: 400 })).toBe("not-confirmed");
  });

  it("tells a rate limit", () => {
    expect(authFailure({ code: "over_request_rate_limit", status: 429 })).toBe("limited");
    expect(authFailure({ code: "over_email_send_rate_limit", status: 429 })).toBe("limited");
  });

  it("calls anything else a failure", () => {
    expect(authFailure({ code: "captcha_failed", status: 400 })).toBe("failed");
    expect(authFailure({})).toBe("failed");
  });
});

describe("isNewUserRefusal", () => {
  it("recognises the database refusing to save the new user", () => {
    expect(isNewUserRefusal({ status: 500, message: "Database error saving new user" })).toBe(true);
  });

  it("recognises the database's own violation code", () => {
    expect(
      isNewUserRefusal({ status: 500, code: "23514", message: "violates check constraint" }),
    ).toBe(true);
    expect(isNewUserRefusal({ status: 500, code: "23505" })).toBe(true);
  });

  it("does not take another server error for a refused pseudonym", () => {
    expect(
      isNewUserRefusal({
        status: 500,
        code: "unexpected_failure",
        message: "Error sending confirmation email",
      }),
    ).toBe(false);
    expect(isNewUserRefusal({ status: 422, message: "Database error saving new user" })).toBe(
      false,
    );
    expect(isNewUserRefusal({})).toBe(false);
  });
});
