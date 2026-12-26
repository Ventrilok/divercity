import { describe, expect, it } from "vitest";
import { webLinks } from "./web-links";

const hrefs = (text: string) => webLinks(text).map(({ href }) => href);

describe("webLinks", () => {
  it("finds http, https and www. addresses, the last opened in https", () => {
    expect(webLinks("Plan http://a.ch/x, https://b.ch/y?z=1#t et www.audetat.net")).toEqual([
      { href: "http://a.ch/x", host: "a.ch" },
      { href: "https://b.ch/y?z=1#t", host: "b.ch" },
      { href: "https://www.audetat.net/", host: "www.audetat.net" },
    ]);
    expect(hrefs("HTTPS://B.ch WWW.C.ch")).toEqual(["https://b.ch/", "https://www.c.ch/"]);
  });

  it("leaves out the punctuation around an address, not the parentheses it holds", () => {
    expect(hrefs("(www.a.ch). «\u00a0https://b.ch/x\u00a0»; «www.c.ch»! <www.d.ch>")).toEqual([
      "https://www.a.ch/",
      "https://b.ch/x",
      "https://www.c.ch/",
      "https://www.d.ch/",
    ]);
    expect(hrefs("(voir https://b.ch/Fort_(navire))")).toEqual(["https://b.ch/Fort_(navire)"]);
  });

  it("gives the same address once, however it is written", () => {
    expect(hrefs("www.a.ch, https://www.a.ch/ et https://WWW.a.ch")).toEqual(["https://www.a.ch/"]);
  });

  it("shows the real host, and drops a name placed before it to mislead", () => {
    expect(webLinks("https://google.com@evil.example/")).toEqual([
      { href: "https://evil.example/", host: "evil.example" },
    ]);
    expect(webLinks("https://evil.example\\@google.com")[0]?.host).toBe("evil.example");
    // A look-alike letter shows as the browser's address bar writes it.
    expect(webLinks("https://gооgle.com")[0]?.host).toMatch(/^xn--/);
  });

  it("ignores any other text", () => {
    for (const text of [
      "",
      "Ancre au nord.",
      "javascript:alert(1)",
      "data:text/html,<b>x</b>",
      "ftp://a.ch",
      "bob@www.a.ch",
      "https://",
      "www.",
      "www...",
      "https://a b",
      "https://[x",
    ]) {
      expect(webLinks(text), text).toEqual([]);
    }
  });
});
