import { describe, expect, it } from "vitest";
import {
  brandingToCssVars,
  contrastRatio,
  DEFAULT_BRANDING,
  readableTextOn,
  type TenantBranding,
  validateBranding,
} from "./branding.js";

// Palettes from seed/tenants/*.json (docs/11 §4).
const TMC: TenantBranding = {
  primary: "#0A3A5E",
  secondary: "#0A6BA8",
  accent: "#F5C518",
  accent2: "#E8792B",
  background: "#F6F4EE",
};
const KMC: TenantBranding = {
  primary: "#5B1A1A",
  secondary: "#A23B2A",
  accent: "#E3A21A",
  accent2: "#2E6B4F",
  background: "#F7F3EC",
};

describe("contrastRatio", () => {
  it("matches WCAG reference values", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#777777", "#FFFFFF")).toBeCloseTo(4.48, 2);
  });
});

describe("readableTextOn", () => {
  it("picks white on dark fills and dark on light fills", () => {
    expect(readableTextOn("#0A3A5E")).toBe("#FFFFFF");
    expect(readableTextOn("#F5C518")).toBe("#16191D");
  });
});

describe("validateBranding", () => {
  it("accepts the seeded tenant palettes", () => {
    expect(validateBranding(TMC)).toEqual([]);
    expect(validateBranding(KMC)).toEqual([]);
    expect(validateBranding(DEFAULT_BRANDING)).toEqual([]);
  });

  it("flags a pale primary that cannot carry text or show as a control", () => {
    const codes = validateBranding({ ...TMC, primary: "#9EC9E8" }).map((i) => i.code);
    expect(codes).toContain("PRIMARY_UI_CONTRAST");
  });

  it("flags a link colour that is too light on white", () => {
    const issues = validateBranding({ ...TMC, secondary: "#6FB6E8" });
    expect(issues).toEqual([
      expect.objectContaining({
        code: "SECONDARY_TEXT_CONTRAST",
        field: "secondary",
        required: 4.5,
      }),
    ]);
  });

  it("rejects non-hex input", () => {
    expect(validateBranding({ ...TMC, accent: "yellow" })).toEqual([
      { code: "INVALID_COLOUR", field: "accent" },
    ]);
  });
});

describe("brandingToCssVars", () => {
  it("emits tokens with derived text colours", () => {
    const vars = brandingToCssVars(TMC);
    expect(vars["--brand-primary"]).toBe("#0A3A5E");
    expect(vars["--brand-on-primary"]).toBe("#FFFFFF");
    expect(vars["--brand-on-accent"]).toBe("#16191D");
  });
});
