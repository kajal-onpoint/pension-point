import { describe, expect, it } from "vitest";
import { amountInWords, compareDecimal, formatDate, formatInr, tryFormatDate } from "./format.js";

describe("formatInr", () => {
  it("uses lakh/crore grouping", () => {
    expect(formatInr("115175273")).toBe("₹11,51,75,273.00");
    expect(formatInr("1088760")).toBe("₹10,88,760.00");
    expect(formatInr("999.5")).toBe("₹999.50");
    expect(formatInr("-28400")).toBe("-₹28,400.00");
  });
  it("can drop paise and symbol", () => {
    expect(formatInr("28400", { paise: false })).toBe("₹28,400");
    expect(formatInr("28400.00", { paise: false, symbol: false })).toBe("28,400");
  });
  it("refuses to hide non-zero paise", () => {
    expect(() => formatInr("10.50", { paise: false })).toThrow();
  });
  it("rejects floats in scientific or malformed form", () => {
    expect(() => formatInr("1e5")).toThrow();
    expect(() => formatInr("12.345")).toThrow();
  });
});

describe("formatDate", () => {
  it("formats DD/MM/YYYY", () => {
    expect(formatDate("2026-11-30")).toBe("30/11/2026");
    expect(formatDate("2026-04-01T00:00:00Z")).toBe("01/04/2026");
  });
});

describe("tryFormatDate", () => {
  it("formats ISO dates and leaves other text", () => {
    expect(tryFormatDate("2015-08-01")).toBe("01/08/2015");
    expect(tryFormatDate("25y 3m 0d")).toBe("25y 3m 0d");
  });
});

describe("amountInWords", () => {
  it("writes Indian numbering", () => {
    expect(amountInWords("1088760")).toBe(
      "Rupees Ten Lakh Eighty-Eight Thousand Seven Hundred Sixty Only",
    );
    expect(amountInWords("115175273")).toBe(
      "Rupees Eleven Crore Fifty-One Lakh Seventy-Five Thousand Two Hundred Seventy-Three Only",
    );
    expect(amountInWords("28400")).toBe("Rupees Twenty-Eight Thousand Four Hundred Only");
    expect(amountInWords("0")).toBe("Rupees Zero Only");
    expect(amountInWords("100.05")).toBe("Rupees One Hundred and Five Paise Only");
    expect(amountInWords("12000000000")).toBe("Rupees One Thousand Two Hundred Crore Only");
  });
});

describe("compareDecimal", () => {
  it("orders amounts exactly", () => {
    const sorted = ["1000.5", "999.99", "-5", "0", "28400.00", "-10.25", "1000.05"].sort(
      compareDecimal,
    );
    expect(sorted).toEqual(["-10.25", "-5", "0", "999.99", "1000.05", "1000.5", "28400.00"]);
    expect(compareDecimal("-0", "0")).toBe(0);
  });
});
