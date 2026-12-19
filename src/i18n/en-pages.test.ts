import { describe, expect, it } from "vitest";
import { enAbout } from "./en-about";
import { enContact } from "./en-contact";
import { enFrenchPrevails, enLegal } from "./en-legal";
import { frAbout, type Section } from "./fr-about";
import { frContact } from "./fr-contact";
import { frLegal } from "./fr-legal";

const titles = (sections: readonly Section[]) => sections.map((section) => section.title);

describe("English pages", () => {
  it("translate every section title of « Comment ça marche » and the legal pages", () => {
    const pairs = [
      [enAbout.about.sections, frAbout.about.sections],
      [enLegal.privacy.sections, frLegal.privacy.sections],
      [enLegal.terms.sections, frLegal.terms.sections],
    ] as const;
    for (const [english, french] of pairs) {
      expect(english).toHaveLength(french.length);
      titles(english).forEach((title, index) => expect(title).not.toBe(titles(french)[index]));
    }
  });

  it("translate the Contact page headings", () => {
    expect(enContact.contact.pin.title).not.toBe(frContact.contact.pin.title);
    expect(enContact.contact.code.title).not.toBe(frContact.contact.code.title);
    expect(enContact.contact.email.title).not.toBe(frContact.contact.email.title);
  });

  it("say on the legal pages that the French version prevails, with a link to it", () => {
    expect(enFrenchPrevails.text).toContain("French version prevails");
    expect(enFrenchPrevails.link).not.toBe("");
  });
});
