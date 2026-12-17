import { describe, expect, it } from "vitest";
import { deAbout } from "./de-about";
import { deContact } from "./de-contact";
import { deFrenchPrevails, deLegal } from "./de-legal";
import { frAbout } from "./fr-about";
import { frContact } from "./fr-contact";
import { frLegal } from "./fr-legal";

const titles = (sections: readonly { title: string }[]) => sections.map(({ title }) => title);

describe("German long pages", () => {
  it("translates every section title", () => {
    const pairs = [
      [deAbout.about.sections, frAbout.about.sections],
      [deLegal.privacy.sections, frLegal.privacy.sections],
      [deLegal.terms.sections, frLegal.terms.sections],
    ] as const;
    for (const [german, french] of pairs) {
      const frenchTitles = titles(french);
      expect(titles(german)).toHaveLength(frenchTitles.length);
      titles(german).forEach((title, index) => expect(title).not.toBe(frenchTitles[index]));
    }
    expect(deContact.contact.pin.title).not.toBe(frContact.contact.pin.title);
  });

  it("says the French version prevails, with a link to it", () => {
    expect(deFrenchPrevails.text).not.toBe("");
    expect(deFrenchPrevails.link).not.toBe("");
  });

  it("uses Swiss spelling", () => {
    expect(JSON.stringify([deAbout, deContact, deLegal, deFrenchPrevails])).not.toContain("ß");
  });
});
