import { describe, expect, it } from "vitest";
import { suggestMarathiNameFromEnglish } from "./name-transliterate";

describe("suggestMarathiNameFromEnglish", () => {
  it("transliterates simple Latin names", () => {
    expect(suggestMarathiNameFromEnglish("Ramesh Patil")).toBe("रमेश पतिल");
  });

  it("returns empty for non-Latin input", () => {
    expect(suggestMarathiNameFromEnglish("राज")).toBe("");
  });
});