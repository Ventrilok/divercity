import { describe, expect, it } from "vitest";
import type { Site } from "../data/site-row";
import { fr } from "../i18n/fr";
import {
  CLOSED,
  askRemove,
  cancelForm,
  cancelMove,
  closeSite,
  draftChanged,
  entryFollowed,
  fieldsOf,
  fold,
  openSite,
  startEdit,
  startMove,
  startNew,
  withoutGone,
  writeEnded,
  writeStarted,
  toggleFold,
} from "./site-panel-state";
import { siteFailures, siteFailureText } from "./site-failures";

const site: Site = {
  id: "s1",
  lakeId: "neuchatel",
  name: "Vaumarcus",
  description: "Entrée au port.",
  entry: { lat: 46.88, lon: 6.76 },
  updatedAt: "2026-12-15T08:00:00+00:00",
  authorName: "Marine",
};
const point = { lat: 46.95, lon: 6.87 };
const card = openSite(CLOSED, "s1");
const open = toggleFold(card);
const editing = startEdit(open, site);
const moving = startMove(editing);
const creating = startNew(open);

describe("startNew", () => {
  it("opens an empty form whose entry follows the map, and keeps the open site for « Annuler »", () => {
    expect(creating.form).toEqual({
      draft: { name: "", description: "", entry: null },
      isNew: true,
      following: true,
      fromSheet: true,
    });
    expect(cancelForm(entryFollowed(creating, point))).toEqual(open);
  });

  it("takes the point under the mark as its entry", () => {
    expect(entryFollowed(creating, point).form?.draft.entry).toEqual(point);
  });
});

describe("startEdit", () => {
  it("fills the form with the site, its entry staying put until « Déplacer »", () => {
    expect(editing.form).toEqual({
      draft: { name: "Vaumarcus", description: "Entrée au port.", entry: site.entry },
      isNew: false,
      following: false,
      fromSheet: true,
    });
    expect(entryFollowed(editing, point)).toBe(editing);
  });

  it("gives the sheet back on « Annuler », with the typed changes gone", () => {
    const typed = draftChanged(editing, { name: "Autre", description: "", entry: site.entry });
    expect(cancelForm(typed)).toEqual(open);
  });

  it("unfolds the panel, and gives the short card back on « Annuler » when that showed before", () => {
    const fromCard = startEdit(card, site);
    expect(fromCard.open).toBe(true);
    expect(cancelForm(fromCard)).toEqual(card);
    expect(cancelForm(fold(fromCard))).toEqual(card);
    expect(cancelForm(fold(editing))).toEqual(open);
  });
});

describe("startMove", () => {
  it("makes the entry follow the map", () => {
    expect(moving.form?.following).toBe(true);
    expect(entryFollowed(moving, point).form?.draft.entry).toEqual(point);
  });

  it("gives the sheet back on « Annuler », its entry as it was", () => {
    expect(cancelForm(entryFollowed(moving, point))).toEqual(open);
  });

  it("puts the entry back and stops it following on « Annuler le déplacement », keeping the typed name", () => {
    const renamed = draftChanged(entryFollowed(moving, point), {
      name: "Autre",
      description: "",
      entry: point,
    });
    expect(cancelMove(renamed, site).form).toEqual({
      draft: { name: "Autre", description: "", entry: site.entry },
      isNew: false,
      following: false,
      fromSheet: true,
    });
  });

  it("keeps the point being saved", () => {
    const saving = writeStarted(entryFollowed(moving, point));
    expect(entryFollowed(saving, { lat: 47, lon: 7 }).form?.draft.entry).toEqual(point);
  });

  it("keeps a refused move's message while the entry stays, and drops it once the entry moves", () => {
    const refused = writeEnded(writeStarted(entryFollowed(moving, point)), {
      status: "stranded",
      pins: 2,
    });
    expect(entryFollowed(refused, point).failure).toEqual({ status: "stranded", pins: 2 });
    expect(entryFollowed(refused, { lat: 47, lon: 7 }).failure).toBeNull();
  });
});

describe("writeEnded", () => {
  it("shows a new site's card", () => {
    const saved = writeEnded(writeStarted(creating), { status: "saved", row: { id: "s2" } });
    expect(saved).toEqual({ ...CLOSED, openId: "s2" });
  });

  it("shows the card or the whole sheet, whichever the form was opened from", () => {
    const result = { status: "saved", row: { id: "s1" } } as const;
    expect(writeEnded(writeStarted(startEdit(card, site)), result)).toEqual(card);
    expect(writeEnded(writeStarted(editing), result)).toEqual(open);
  });

  it("keeps the form and tells why when the save fails", () => {
    const ended = writeEnded(writeStarted(editing), { status: "taken" });
    expect(ended).toEqual({ ...editing, failure: { status: "taken" } });
    expect(ended.failure && siteFailureText(ended.failure)).toBe(fr.sites.taken);
  });

  it("says how many pins a refused entry move would leave more than 1 km away", () => {
    const ended = writeEnded(writeStarted(editing), { status: "stranded", pins: 3 });
    expect(ended.failure && siteFailureText(ended.failure)).toBe(
      "3 épingles seraient à plus de 1\u00a0km du nouveau point d'entrée.",
    );
    expect(siteFailureText({ status: "stranded", pins: 1 })).toBe(
      "1 épingle serait à plus de 1\u00a0km du nouveau point d'entrée.",
    );
  });

  it("keeps the question when a deletion is refused", () => {
    const ended = writeEnded(writeStarted(askRemove(open)), { status: "in-use" });
    expect(ended).toMatchObject({ confirming: true, busy: false, failure: { status: "in-use" } });
  });
});

describe("writeStarted", () => {
  it("drops the last failure so a repeated one shows afresh", () => {
    const failed = writeEnded(writeStarted(editing), { status: "limited" });
    expect(writeStarted(failed)).toMatchObject({ busy: true, failure: null });
  });
});

describe("closeSite and openSite", () => {
  it("close the sheet but leave an open form alone", () => {
    expect(closeSite(open)).toEqual(CLOSED);
    expect(closeSite(editing)).toBe(editing);
    expect(openSite(creating, "s3")).toBe(creating);
  });
});

describe("withoutGone", () => {
  it("closes the sheet and the form of a site no longer read, as after its deletion", () => {
    const removed = writeEnded(writeStarted(askRemove(open)), {
      status: "saved",
      row: { id: "s1" },
    });
    expect(withoutGone(removed, [])).toEqual(CLOSED);
    expect(withoutGone(editing, [{ id: "s2" }])).toEqual(CLOSED);
  });

  it("keeps a live site, and a new site's form", () => {
    expect(withoutGone(editing, [{ id: "s1" }])).toBe(editing);
    expect(withoutGone(creating, [])).toBe(creating);
  });
});

describe("fieldsOf", () => {
  it("trims the name and keeps the description as typed", () => {
    const draft = { name: "  Port  ", description: " Ligne 1\nLigne 2 ", entry: point };
    expect(fieldsOf(draft)).toEqual({
      name: "Port",
      description: " Ligne 1\nLigne 2 ",
      entry: point,
    });
  });

  it("has nothing to save before the map gives a new site's entry", () => {
    expect(fieldsOf({ name: "Port", description: "", entry: null })).toBeNull();
  });
});

describe("siteFailures", () => {
  it("gives each failure its own message", () => {
    expect(siteFailures()).toEqual({
      conflict: fr.sites.conflict,
      refused: fr.sites.refused,
      limited: fr.sites.limited,
      taken: fr.sites.taken,
      "in-use": fr.sites.inUse,
      "unknown-lake": fr.sites.unknownLake,
      "signed-out": fr.sites.signedOut,
      failed: fr.sites.failed,
    });
  });
});
