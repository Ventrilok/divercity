import { afterEach, describe, expect, it, vi } from "vitest";
import { shareOrCopy } from "./share-or-copy";

const URL = "https://divercity.me/?pin=abc";

function stubNavigator(parts: { share?: () => Promise<void>; writeText?: () => Promise<void> }) {
  vi.stubGlobal("navigator", {
    ...(parts.share && { share: parts.share }),
    ...(parts.writeText && { clipboard: { writeText: parts.writeText } }),
  });
}

describe("shareOrCopy", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("leaves no status when the system share succeeds", async () => {
    const share = vi.fn(() => Promise.resolve());
    stubNavigator({ share });
    expect(await shareOrCopy("Wreck", URL)).toBeNull();
    expect(share).toHaveBeenCalledWith({ title: "Wreck", url: URL });
  });

  it("leaves no status when the diver closes the share sheet", async () => {
    const abort = new DOMException("closed", "AbortError");
    const writeText = vi.fn(() => Promise.resolve());
    stubNavigator({ share: () => Promise.reject(abort), writeText });
    expect(await shareOrCopy("Wreck", URL)).toBeNull();
    expect(writeText).not.toHaveBeenCalled();
  });

  it("copies when the share fails for another reason", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    stubNavigator({ share: () => Promise.reject(new Error("broken")), writeText });
    expect(await shareOrCopy("Wreck", URL)).toEqual({ kind: "copied" });
    expect(writeText).toHaveBeenCalledWith(URL);
  });

  it("copies when there is no system share", async () => {
    stubNavigator({ writeText: () => Promise.resolve() });
    expect(await shareOrCopy("Wreck", URL)).toEqual({ kind: "copied" });
  });

  it("gives the link to copy by hand when the copy fails", async () => {
    stubNavigator({ writeText: () => Promise.reject(new Error("denied")) });
    expect(await shareOrCopy("Wreck", URL)).toEqual({ kind: "manual", url: URL });
  });

  it("gives the link to copy by hand when there is no clipboard", async () => {
    stubNavigator({});
    expect(await shareOrCopy("Wreck", URL)).toEqual({ kind: "manual", url: URL });
  });
});
