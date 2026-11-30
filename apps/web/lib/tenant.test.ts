import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { validateBranding } from "@pp/ui";
import { describe, expect, it } from "vitest";
import { resolveTenant } from "./tenant";
import { TENANTS } from "./tenant-registry";

const seed = (code: string) =>
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL(`../../../seed/tenants/${code}.json`, import.meta.url)),
      "utf8",
    ),
  ).tenant;

describe("resolveTenant", () => {
  it("resolves by subdomain", () => {
    expect(resolveTenant("kmc.pensionpoint.in").code).toBe("KMC");
    expect(resolveTenant("tmc.localhost:3000").code).toBe("TMC");
  });
  it("falls back to TMC for bare hosts", () => {
    expect(resolveTenant("localhost:3000").code).toBe("TMC");
    expect(resolveTenant(null).code).toBe("TMC");
  });
});

describe("tenant registry stub", () => {
  it.each(TENANTS.map((t) => [t.subdomain, t] as const))("%s mirrors its seed file", (sub, t) => {
    const s = seed(sub);
    expect(t.code).toBe(s.code);
    expect(t.nameEn).toBe(s.name_en);
    expect(t.nameMr).toBe(s.name_mr);
    expect(t.productNameEn).toBe(s.product_name);
    expect(t.defaultLang).toBe(s.default_lang);
    const b = s.branding;
    expect(t.branding).toEqual({
      primary: b.primary,
      secondary: b.secondary,
      accent: b.accent,
      accent2: b.accent2,
      background: b.background,
    });
  });
  it.each(TENANTS.map((t) => [t.code, t] as const))("%s palette passes WCAG AA", (_c, t) => {
    expect(validateBranding(t.branding)).toEqual([]);
  });
});
