import { describe, expect, it } from "vitest";
import {
  authFailure,
  isNewUserRefusal,
  passwordChangeFailure,
  passwordResetFailure,
} from "./auth-result";

describe("authFailure", () => {
  it("tells a too weak password", () => {
    expect(authFailure({ code: "weak_password", status: 422 })).toBe("weak-password");
  });

  it("tells wrong credentials and an unconfirmed address", () => {
    expect(authFailure({ code: "invalid_credentials", status: 400 })).toBe("wrong-credentials");
    expect(authFailure({ code: "email_not_confirmed", status: 400 })).toBe("not-confirmed");
  });

  it("tells a new password equal to the old one", () => {
    expect(authFailure({ code: "same_password", status: 422 })).toBe("same-password");
  });

  it("tells a wrong or expired e-mail code", () => {
    expect(authFailure({ code: "otp_expired", status: 403 })).toBe("wrong-code");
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

describe("passwordResetFailure", () => {
  it("answers « sent » when the address was just sent a link", () => {
    expect(passwordResetFailure({ code: "over_email_send_rate_limit", status: 429 })).toBe("sent");
  });

  it("keeps « limited » for the limits that are not about one address", () => {
    expect(passwordResetFailure({ code: "over_request_rate_limit", status: 429 })).toBe("limited");
    expect(passwordResetFailure({ status: 429 })).toBe("limited");
  });

  it("maps other errors like any sign-in error", () => {
    expect(passwordResetFailure({ code: "captcha_failed", status: 400 })).toBe("failed");
  });
});

describe("passwordChangeFailure", () => {
  it("tells a wrong current password", () => {
    expect(passwordChangeFailure({ code: "current_password_invalid", status: 400 })).toBe(
      "wrong-password",
    );
  });

  it("maps other errors like any sign-in error", () => {
    expect(passwordChangeFailure({ code: "weak_password", status: 422 })).toBe("weak-password");
    expect(passwordChangeFailure({ code: "same_password", status: 422 })).toBe("same-password");
    expect(passwordChangeFailure({})).toBe("failed");
  });
});
