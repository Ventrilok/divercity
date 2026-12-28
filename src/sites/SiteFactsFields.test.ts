import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { NO_FACTS, type SiteFacts } from "../data/site-row";
import { fr } from "../i18n/fr";
import { SiteFactsFields } from "./SiteFactsFields";

const words = fr.sites.facts;
const drawn = (facts: Partial<SiteFacts> = {}) =>
  renderToStaticMarkup(
    createElement(SiteFactsFields, { facts: { ...NO_FACTS, ...facts }, onChange: () => {} }),
  ).replaceAll("&#x27;", "'");
const checkedIn = (html: string) =>
  [...html.matchAll(/<label.*?<\/label>/g)]
    .filter(([label]) => label.includes('checked=""'))
    .map(([label]) => label.replace(/<[^>]+>/g, ""));

it("shows each level with its definition, and « Je ne sais pas » chosen until a diver knows", () => {
  const html = drawn();
  for (const { name, definition } of Object.values(words.levels)) {
    expect(html).toContain(name);
    expect(html).toContain(definition);
  }
  expect(checkedIn(html)).toEqual([words.levelUnknown]);
});

it("shows what the site has: both ways in, its level", () => {
  const { name, definition } = words.levels.advanced;
  expect(checkedIn(drawn({ fromShore: true, byBoat: true, level: "advanced" }))).toEqual([
    words.fromShore,
    words.byBoat,
    name + definition,
  ]);
});

it("requires nothing, and stops each of the three texts at 500 characters", () => {
  expect(drawn()).not.toContain("required");
  expect(drawn().match(/maxLength="500"/gi)).toHaveLength(3);
});
