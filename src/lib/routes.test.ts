import { describe, expect, it } from "vitest";
import { homeRedirect, returnAddress, screenAt, signInAddress } from "./routes";

describe("screenAt", () => {
  it.each([
    ["/boudry-plage", "map"],
    ["/boudry-plage/epingles", "pins"],
    ["/connexion", "signIn"],
    ["/inscription", "signUp"],
    ["/mot-de-passe-oublie", "forgotPassword"],
    ["/profil", "profile"],
    ["/contact", "contact"],
    ["/a-propos", "about"],
  ])("finds the screen at %s", (path, screen) => {
    expect(screenAt(path)).toBe(screen);
  });

  it("forgives a final slash", () => {
    expect(screenAt("/boudry-plage/")).toBe("map");
    expect(screenAt("/contact//")).toBe("contact");
  });

  it.each(["/", "/nulle-part", "/boudry-plage/nulle-part", "/Contact", "/epingles"])(
    "finds no screen at %s",
    (path) => expect(screenAt(path)).toBeNull(),
  );
});

describe("homeRedirect", () => {
  it("leads the root to the map, keeping the pin, the view and the fragment", () => {
    const old = { pathname: "/", search: "?lat=46.95&lon=6.87&zoom=15.0&pin=abc", hash: "#keep" };
    expect(homeRedirect(old)).toBe("/boudry-plage?lat=46.95&lon=6.87&zoom=15.0&pin=abc#keep");
  });

  it("leads the bare root to the map", () => {
    expect(homeRedirect({ pathname: "/", search: "", hash: "" })).toBe("/boudry-plage");
  });

  it("leaves every other address alone", () => {
    expect(homeRedirect({ pathname: "/contact", search: "", hash: "" })).toBeNull();
    expect(homeRedirect({ pathname: "/nulle-part", search: "?pin=abc", hash: "" })).toBeNull();
  });
});

describe("returnAddress", () => {
  it("leads back to the page the sign-in was asked from", () => {
    expect(
      returnAddress(new URL(signInAddress("/boudry-plage/epingles"), "https://x.test").search),
    ).toBe("/boudry-plage/epingles");
  });

  it("leads to the map when no page is named", () => {
    expect(returnAddress("")).toBe("/boudry-plage");
  });

  it("never leads to another site", () => {
    for (const away of ["https://evil.test", "//evil.test", "/\\evil.test", "evil.test"]) {
      expect(returnAddress(`?retour=${encodeURIComponent(away)}`)).toBe("/boudry-plage");
    }
  });
});
