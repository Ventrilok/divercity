import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import { NO_FACTS } from "../data/site-row";
import { followedDraft, newDraft } from "./draft";
import {
  INITIAL_PANEL,
  cancelEditor,
  editDraft,
  placed,
  selectPin,
  showList,
  startPlacing,
} from "./panel-state";

const first: Pin = {
  id: "first",
  siteId: "boudry",
  name: "first",
  type: "wreck",
  point: { lat: 46.9, lon: 6.8 },
  depthM: null,
  depthTyped: false,
  note: "",
  updatedAt: "2026-12-05T06:37:41.209274+00:00",
  authorName: null,
  createdBy: null,
};

describe("adding a new pin", () => {
  const place = { point: { lat: 46.95, lon: 6.87 }, depthM: 12.3 };
  const opened = { ...INITIAL_PANEL, notice: "finishEditing" as const };
  const sites = [
    {
      id: "near",
      lakeId: "neuchatel",
      facts: NO_FACTS,
      name: "Près",
      entry: place.point,
      updatedAt: "",
      description: "",
      authorName: null,
    },
    {
      id: "far",
      lakeId: "neuchatel",
      facts: NO_FACTS,
      name: "Loin",
      entry: { lat: 46.9, lon: 6.8 },
      updatedAt: "",
      description: "",
      authorName: null,
    },
  ];
  const farther = { point: { lat: 46.9, lon: 6.8 }, depthM: 30.04 };
  const form = placed(startPlacing(INITIAL_PANEL, "new"), place, sites);
  const editorOf = (state: typeof form) =>
    state.view.kind === "editor" ? state.view.editor : null;

  it("opens the panel and clears the notice when adding starts", () => {
    const state = startPlacing(opened, "new");
    expect(state.placing).toBe("new");
    expect(state.open).toBe(true);
    expect(state.notice).toBeNull();
  });

  it("opens the form at the first point under the mark, which keeps following the map", () => {
    expect(form.view).toEqual({
      kind: "editor",
      editor: {
        pinId: null,
        base: null,
        draft: newDraft(place, sites),
        failure: null,
        conflict: null,
        siteChosen: false,
        saveAsked: false,
        fromSheet: false,
      },
    });
    expect(form.placing).toBe("new");
    expect(form.open).toBe(true);
  });

  it("moves the point, its model depth and the nearest site with the map", () => {
    const typed = editDraft(form, { ...newDraft(place, sites), name: "Épave" });
    const draft = editorOf(placed(typed, farther, sites))?.draft;
    expect(draft).toEqual(
      followedDraft({ ...newDraft(place, sites), name: "Épave" }, farther, sites),
    );
    expect(draft?.site).toBe("far");
  });

  it("keeps the site the diver chose as the map moves", () => {
    const chosen = editDraft(form, { ...newDraft(place, sites), site: "near" });
    expect(editorOf(chosen)?.siteChosen).toBe(false);
    const changed = editDraft(form, { ...newDraft(place, sites), site: "far" });
    expect(editorOf(changed)?.siteChosen).toBe(true);
    const back = editDraft(changed, { ...newDraft(place, sites), site: "near" });
    expect(editorOf(placed(back, farther, sites))?.draft.site).toBe("near");
  });

  it("ends when a pin is chosen before the form opens", () => {
    const state = selectPin(startPlacing(INITIAL_PANEL, "new"), first);
    expect(state.placing).toBeNull();
    expect(state.view).toEqual({ kind: "sheet", pinId: "first", confirmingDelete: false });
  });

  it("ignores a point that comes once the form is closed", () => {
    const closed = cancelEditor(form);
    expect(placed(closed, farther, sites)).toBe(closed);
  });

  // After a save whose reload no longer finds the pin, the form gives way to the list.
  it("stops following the map when the form gives way to the list", () => {
    const listed = showList(form);
    expect(listed.placing).toBeNull();
    expect(placed(listed, farther, sites)).toBe(listed);
  });

  it("goes back to the list when the form of a new pin is cancelled", () => {
    const state = cancelEditor(form);
    expect(state.view).toEqual({ kind: "list" });
    expect(state.placing).toBeNull();
  });

  it("asks for the focus to return to the add button when the form is cancelled", () => {
    expect(cancelEditor(form).addFocus).toBe(form.addFocus + 1);
  });

  it("keeps the form and asks to finish it when another pin is chosen", () => {
    const state = selectPin(form, first);
    expect(state.view).toEqual(form.view);
    expect(state.notice).toBe("finishEditing");
    expect(state.focus).toBe(form.focus);
  });

  it("clears the notice once the form is left", () => {
    expect(cancelEditor(selectPin(form, first)).notice).toBeNull();
  });
});
