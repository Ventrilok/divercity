import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NoteSection } from "./NoteSection";

const drawn = (text: string) =>
  renderToStaticMarkup(createElement(NoteSection, { title: "Description", text }));

describe("NoteSection", () => {
  it("shows nothing without a text, title included", () => {
    expect(drawn("")).toBe("");
    expect(drawn(" \n")).toBe("");
  });

  it("keeps a diver's text as text, and tells two links to one site apart", () => {
    const html = drawn("<img src=x> www.a.ch/1 www.a.ch/2");
    expect(html).toContain("<h4>Description</h4>");
    expect(html).toContain("&lt;img src=x&gt; www.a.ch/1 www.a.ch/2</p>");
    expect(html).not.toContain("<img");
    expect(html.match(/<a [^>]*>/g)).toHaveLength(2);
    expect(html).toContain('aria-label="https://www.a.ch/1"');
    expect(html).toContain('aria-label="https://www.a.ch/2"');
    expect(html.match(/target="_blank" rel="nofollow ugc noopener noreferrer"/g)).toHaveLength(2);
  });
});
