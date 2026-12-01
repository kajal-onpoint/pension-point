import { describe, expect, it } from "vitest";
import { navAllowed } from "./nav-access";

describe("navAllowed", () => {
  it("shows open items to everyone", () => {
    expect(navAllowed(null, [])).toBe(true);
  });
  it("needs one of the listed permissions", () => {
    expect(navAllowed(["case.view.scope", "case.view.all"], ["case.view.all"])).toBe(true);
    expect(navAllowed(["case.view.scope", "case.view.all"], ["roll.view"])).toBe(false);
    expect(navAllowed(["case.create"], [])).toBe(false);
  });
});
