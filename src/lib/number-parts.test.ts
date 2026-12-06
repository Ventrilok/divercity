import { describe, expect, it } from "vitest";
import { numberParts } from "./number-parts";

describe("numberParts", () => {
  it("keeps the sentence whole when put back together", () => {
    const sentence = "Cap magnétique 123°, retour 303°";
    expect(
      numberParts(sentence)
        .map((part) => part.text)
        .join(""),
    ).toBe(sentence);
  });

  it("marks distances, bearings and depths as numbers", () => {
    const numbers = (sentence: string) =>
      numberParts(sentence)
        .filter((part) => part.isNumber)
        .map((part) => part.text);
    expect(numbers("1'234 m à plat")).toEqual(["1'234 m"]);
    expect(numbers("Cap magnétique 123°, retour 303°")).toEqual(["123°", "303°"]);
    expect(numbers("De 12,5 m à 40,0 m de profondeur")).toEqual(["12,5 m", "40,0 m"]);
  });

  it("leaves a sentence without numbers as one text", () => {
    expect(numberParts("Touchez le point d'arrivée.")).toEqual([
      { text: "Touchez le point d'arrivée.", isNumber: false },
    ]);
  });
});
