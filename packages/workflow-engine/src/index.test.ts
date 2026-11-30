import { describe, expect, it } from "vitest";
import { requiresReason } from "./index.js";

describe("requiresReason", () => {
  it("requires a reason for return and reject", () => {
    expect(requiresReason("RETURN")).toBe(true);
    expect(requiresReason("REJECT")).toBe(true);
  });
  it("does not require one for approve or submit", () => {
    expect(requiresReason("APPROVE")).toBe(false);
    expect(requiresReason("SUBMIT")).toBe(false);
  });
});
