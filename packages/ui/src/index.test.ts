import { describe, expect, it } from "vitest";
import { formatDate, formatInr } from "./index.js";

describe("formatInr", () => {
  it("uses lakh/crore grouping", () => {
    expect(formatInr("115175273")).toBe("₹11,51,75,273.00");
    expect(formatInr("1088760")).toBe("₹10,88,760.00");
    expect(formatInr("999.5")).toBe("₹999.50");
  });
});

describe("formatDate", () => {
  it("formats DD/MM/YYYY", () => {
    expect(formatDate("2026-11-30")).toBe("30/11/2026");
  });
});
