import { describe, expect, it } from "vitest";
import { safeNext } from "./next-path";

describe("safeNext", () => {
  it("keeps same-site paths", () => {
    expect(safeNext("/cases?tab=mine")).toBe("/cases?tab=mine");
  });
  it("refuses other origins, protocol-relative and odd paths", () => {
    for (const bad of [
      "https://evil.example",
      "//evil.example",
      "/\\evil",
      "javascript:alert(1)",
      "/a b",
      "",
      null,
      "/login",
    ]) {
      expect(safeNext(bad)).toBe("/");
    }
  });
});
