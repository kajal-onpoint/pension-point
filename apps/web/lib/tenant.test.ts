import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { validateBranding } from "@pp/ui";
import { describe, expect, it } from "vitest";
import { UNAVAILABLE_SHELL, tenantCodeForHost, toShellConfig } from "./tenant";

const seed = (code: string) =>
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL(`../../../seed/tenants/${code}.json`, import.meta.url)),
      "utf8",
    ),
  ).tenant;

describe("tenantCodeForHost", () => {
  it("reads the subdomain", () => {
    expect(tenantCodeForHost("kmc.pensionpoint.in")).toBe("KMC");
    expect(tenantCodeForHost("tmc.localhost:3000")).toBe("TMC");
  });
  it("falls back to TMC for bare and preview hosts", () => {
    expect(tenantCodeForHost("localhost:3000")).toBe("TMC");
    expect(tenantCodeForHost(null)).toBe("TMC");
    expect(tenantCodeForHost("pension-point-web-abc123.vercel.app")).toBe("TMC");
  });
});

describe("toShellConfig", () => {
  const api = {
    code: "KMC",
    nameEn: "Kolhapur Municipal Corporation",
    nameMr: "कोल्हापूर महानगरपालिका",
    productNameEn: "KMC – Pension Point",
    productNameMr: "कोल्हापूर मनपा – पेन्शन पॉइंट",
    status: "SETUP",
    defaultLang: "en",
    branding: {
      primary: "#5B1A1A",
      secondary: "#A23B2A",
      accent: "#E3A21A",
      accent2: "#2E6B4F",
      background: "#F7F3EC",
      logo: "x",
    },
  };
  it("maps the tenancy API response", () => {
    const s = toShellConfig(api)!;
    expect(s).toMatchObject({
      code: "KMC",
      productNameMr: api.productNameMr,
      logoSrc: "/tenants/kmc/logo.svg",
    });
    expect(s.branding).toEqual({
      primary: "#5B1A1A",
      secondary: "#A23B2A",
      accent: "#E3A21A",
      accent2: "#2E6B4F",
      background: "#F7F3EC",
    });
  });
  it("defends against bad fields", () => {
    const s = toShellConfig({
      ...api,
      status: "WEIRD",
      defaultLang: "fr",
      branding: { primary: "red" },
      productNameMr: null,
    })!;
    expect(s.status).toBe("SETUP");
    expect(s.defaultLang).toBe("en");
    expect(s.branding.primary).toBe(UNAVAILABLE_SHELL.branding.primary);
    expect(s.productNameMr).toBe(api.productNameEn);
    expect(toShellConfig({})).toBeNull();
  });
  it("the neutral shell is not a tenant and shows the DRAFT watermark", () => {
    expect(UNAVAILABLE_SHELL.code).toBe("");
    expect(UNAVAILABLE_SHELL.status).not.toBe("LIVE");
  });
});

describe("seeded tenant palettes", () => {
  it.each(["tmc", "kmc"])("%s passes WCAG AA", (code) => {
    const { primary, secondary, accent, accent2, background } = seed(code).branding;
    expect(validateBranding({ primary, secondary, accent, accent2, background })).toEqual([]);
  });
});
