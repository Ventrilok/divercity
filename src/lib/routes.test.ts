import { describe, expect, it } from "vitest";
import { fragmentId, homeRedirect, returnAddress, screenAt, signInAddress } from "./routes";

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
    ["/confidentialite", "privacy"],
    ["/conditions-utilisation", "terms"],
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

  it("leads /index.html, as a bookmark may name the root, to the map too", () => {
    expect(homeRedirect({ pathname: "/index.html", search: "?pin=abc", hash: "" })).toBe(
      "/boudry-plage?pin=abc",
    );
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

  it("reads the address as the browser does: tabs and line breaks do not make another site look like a path", () => {
    for (const away of [
      "/\t/evil.test",
      "/\n/evil.test",
      "/\r\\evil.test",
      "/\t\\evil.test",
      "//[::",
    ]) {
      expect(returnAddress(`?retour=${encodeURIComponent(away)}`)).toBe("/boudry-plage");
    }
  });

  it("keeps the query and the fragment of the page", () => {
    const page = "/a-propos?x=1#comment-ca-marche";
    expect(returnAddress(`?retour=${encodeURIComponent(page)}`)).toBe(page);
  });

  it("never leads back to an account page, which would hold a signed-in diver", () => {
    for (const page of ["/connexion", "/inscription/", "/mot-de-passe-oublie?retour=%2F"]) {
      expect(returnAddress(`?retour=${encodeURIComponent(page)}`)).toBe("/boudry-plage");
    }
  });
});

describe("fragmentId", () => {
  it("reads the id a fragment names", () => {
    expect(fragmentId("#comment-ca-marche")).toBe("comment-ca-marche");
    expect(fragmentId("#%C3%A9t%C3%A9")).toBe("été");
  });

  it("gives nothing for no fragment or one that cannot be read", () => {
    for (const hash of ["", "#", "#%", "#100%", "#%E9"]) expect(fragmentId(hash)).toBeNull();
  });
});
