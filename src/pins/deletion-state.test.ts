import { describe, expect, it } from "vitest";
import type { Pin } from "../data/pin-row";
import {
  askDelete,
  keepPin,
  removed,
  restored,
  writeChanged,
  writeFailed,
  writeStarted,
} from "./deletion-state";
import { INITIAL_PANEL, openEditor, selectPin, type PanelState } from "./panel-state";

const pin: Pin = {
  id: "wreck",
  siteId: "boudry",
  name: "Épave",
  type: "wreck",
  point: { lat: 46.9, lon: 6.8 },
  depthM: null,
  depthTyped: false,
  note: "",
  updatedAt: "2026-12-05T06:37:41.209274+00:00",
  authorName: null,
  createdBy: null,
};

const onSheet = selectPin(INITIAL_PANEL, pin);
const inForm = openEditor(onSheet, pin);

function confirmingOf(state: PanelState): boolean | null {
  return state.view.kind === "sheet" ? state.view.confirmingDelete : null;
}

describe("asking to delete", () => {
  it("shows the question on the sheet", () => {
    expect(confirmingOf(onSheet)).toBe(false);
    expect(confirmingOf(askDelete(onSheet))).toBe(true);
  });

  it("is ignored away from a sheet", () => {
    expect(askDelete(INITIAL_PANEL)).toBe(INITIAL_PANEL);
  });

  it("is dropped by keeping the pin, which also clears the last failure", () => {
    const failed = writeFailed(askDelete(onSheet), "failed");
    const kept = keepPin(failed);
    expect(confirmingOf(kept)).toBe(false);
    expect(kept.notice).toBeNull();
  });
});

describe("a deletion that went through", () => {
  it("goes back to the list with the notice and the keyboard on 'Add a pin'", () => {
    const state = removed(askDelete(onSheet));
    expect(state.view).toEqual({ kind: "list" });
    expect(state.notice).toBe("removed");
    expect(state.addFocus).toBe(onSheet.addFocus + 1);
    expect(state.open).toBe(true);
  });

  it("only leaves the form alone when the answer comes while one is open", () => {
    expect(removed(inForm)).toBe(inForm);
  });
});

describe("a pin put back online", () => {
  it("opens its sheet, centred on the map, as a tap on its pin does", () => {
    const state = restored(INITIAL_PANEL, pin);
    expect(state.view).toEqual({ kind: "sheet", pinId: "wreck", confirmingDelete: false });
    expect(state.open).toBe(false);
    expect(state.focus?.point).toEqual(pin.point);
  });

  it("clears the notice that said where to find it", () => {
    expect(restored(removed(onSheet), pin).notice).toBeNull();
  });

  it("leaves a form alone when the answer comes while one is open", () => {
    expect(restored(inForm, pin)).toBe(inForm);
  });
});

describe("a deletion refused because the pin changed meanwhile", () => {
  const asked = askDelete(onSheet);

  it("closes the question and says so, on the reloaded sheet", () => {
    const state = writeChanged(asked, [pin]);
    expect(state.notice).toBe("changed");
    expect(state.view).toEqual({ kind: "sheet", pinId: "wreck", confirmingDelete: false });
  });

  it("goes back to the list when the pin is gone after the reload", () => {
    const state = writeChanged(asked, []);
    expect(state.notice).toBe("changed");
    expect(state.view).toEqual({ kind: "list" });
  });

  it("keeps the sheet when the reload failed: nothing says the pin is gone", () => {
    expect(writeChanged(asked, null).view.kind).toBe("sheet");
  });

  it("leaves a form alone", () => {
    expect(writeChanged(inForm, [pin])).toBe(inForm);
  });
});

describe("a deletion that failed for another reason", () => {
  it("shows the failure as the notice and keeps the question open", () => {
    const state = writeFailed(askDelete(onSheet), "limited");
    expect(state.notice).toBe("limited");
    expect(confirmingOf(state)).toBe(true);
  });

  it("says a pin now more than 1 km from its site cannot be restored, instead of inviting a retry", () => {
    expect(writeFailed(onSheet, "refused").notice).toBe("tooFar");
  });

  it("says a pin whose site was deleted cannot be restored, instead of inviting a retry", () => {
    expect(writeFailed(onSheet, "in-use").notice).toBe("siteGone");
  });

  it("keeps the signed-out failure", () => {
    expect(writeFailed(onSheet, "signed-out").notice).toBe("signed-out");
  });

  it("leaves a form alone", () => {
    expect(writeFailed(inForm, "failed")).toBe(inForm);
  });
});

describe("a restore refused because the pin changed meanwhile", () => {
  it("says so on the list, which stays", () => {
    const listed = removed(onSheet);
    const state = writeChanged(listed, [pin]);
    expect(state.notice).toBe("changed");
    expect(state.view).toEqual({ kind: "list" });
  });
});

describe("a write that starts", () => {
  it("clears the notice, so a repeated outcome appears afresh", () => {
    const failed = writeFailed(askDelete(onSheet), "failed");
    expect(writeStarted(failed).notice).toBeNull();
    expect(writeStarted(failed).view).toEqual(failed.view);
  });
});
