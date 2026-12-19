import { describe, expect, it } from "vitest";
import {
  fragmentId,
  homeRedirect,
  returnAddress,
  screenAt,
  signInAddress,
  sitePinsAddress,
  siteIdIn,
} from "./routes";

describe("screenAt", () => {
  it.each([
    ["/map", "map"],
    ["/map/pins", "pins"],
    ["/sign-in", "signIn"],
    ["/sign-up", "signUp"],
    ["/forgot-password", "forgotPassword"],
    ["/profile", "profile"],
    ["/contact", "contact"],
    ["/about", "about"],
    ["/privacy", "privacy"],
    ["/terms", "terms"],
  ])("finds the screen at %s", (path, screen) => {
    expect(screenAt(path)).toBe(screen);
  });

  it("forgives a final slash", () => {
    expect(screenAt("/map/")).toBe("map");
    expect(screenAt("/contact//")).toBe("contact");
  });

  it.each([
    "/",
    "/nulle-part",
    "/map/nulle-part",
    "/Contact",
    "/pins",
    "/boudry-plage",
    "/connexion",
  ])("finds no screen at %s", (path) => expect(screenAt(path)).toBeNull());
});

describe("homeRedirect", () => {
  it("leads the root to the map, keeping the pin, the view and the fragment", () => {
    const old = { pathname: "/", search: "?lat=46.95&lon=6.87&zoom=15.0&pin=abc", hash: "#keep" };
    expect(homeRedirect(old)).toBe("/map?lat=46.95&lon=6.87&zoom=15.0&pin=abc#keep");
  });

  it("leads /index.html, as a bookmark may name the root, to the map too", () => {
    expect(homeRedirect({ pathname: "/index.html", search: "?pin=abc", hash: "" })).toBe(
      "/map?pin=abc",
    );
  });

  it("leads the bare root to the map", () => {
    expect(homeRedirect({ pathname: "/", search: "", hash: "" })).toBe("/map");
  });

  it("leaves every other address alone", () => {
    expect(homeRedirect({ pathname: "/contact", search: "", hash: "" })).toBeNull();
    expect(homeRedirect({ pathname: "/nulle-part", search: "?pin=abc", hash: "" })).toBeNull();
  });
});

describe("sitePinsAddress", () => {
  it("names the site whose pins the pins page lists", () => {
    const address = sitePinsAddress("abc");
    expect(address).toBe("/map/pins?site=abc");
    expect(siteIdIn(new URL(address, "https://x.test").search)).toBe("abc");
    expect(siteIdIn("")).toBeNull();
  });
});

describe("signInAddress", () => {
  it("names the page to come back to", () => {
    expect(signInAddress("/profile")).toBe("/sign-in?return=%2Fprofile");
  });
});

describe("returnAddress", () => {
  it("reads the page named by return", () => {
    expect(returnAddress("?return=/profile")).toBe("/profile");
  });

  it("ignores the former French name of the parameter", () => {
    expect(returnAddress("?retour=/profile")).toBe("/map");
  });

  it("leads back to the exact map view, pin included, the sign-in was asked from", () => {
    const page = "/map?lat=46.95000&lon=6.85000&zoom=15.2&view=aerial&pin=abc";
    expect(returnAddress(new URL(signInAddress(page), "https://x.test").search)).toBe(page);
  });

  it("leads back to the page the sign-in was asked from", () => {
    expect(returnAddress(new URL(signInAddress("/map/pins"), "https://x.test").search)).toBe(
      "/map/pins",
    );
  });

  it("leads to the map when no page is named", () => {
    expect(returnAddress("")).toBe("/map");
  });

  it("never leads to another site", () => {
    for (const away of ["https://evil.test", "//evil.test", "/\\evil.test", "evil.test"]) {
      expect(returnAddress(`?return=${encodeURIComponent(away)}`)).toBe("/map");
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
      expect(returnAddress(`?return=${encodeURIComponent(away)}`)).toBe("/map");
    }
  });

  it("keeps the query and the fragment of the page", () => {
    const page = "/about?x=1#how-it-works";
    expect(returnAddress(`?return=${encodeURIComponent(page)}`)).toBe(page);
  });

  it("never leads back to an account page, which would hold a signed-in diver", () => {
    for (const page of ["/sign-in", "/sign-up/", "/forgot-password?return=%2F"]) {
      expect(returnAddress(`?return=${encodeURIComponent(page)}`)).toBe("/map");
    }
  });
});

describe("fragmentId", () => {
  it("reads the id a fragment names", () => {
    expect(fragmentId("#how-it-works")).toBe("how-it-works");
    expect(fragmentId("#%C3%A9t%C3%A9")).toBe("été");
  });

  it("gives nothing for no fragment or one that cannot be read", () => {
    for (const hash of ["", "#", "#%", "#100%", "#%E9"]) expect(fragmentId(hash)).toBeNull();
  });
});
