import type { Language, TenantStatus } from "@pp/shared";
import type { TenantBranding } from "@pp/ui";

/** What the web shell needs to brand a request. */
export interface TenantShellConfig {
  code: string;
  subdomain: string;
  nameEn: string;
  nameMr: string;
  productNameEn: string;
  productNameMr: string;
  defaultLang: Language;
  status: TenantStatus;
  branding: TenantBranding;
  logoSrc: string;
}

/**
 * DEV STUB. Story 0.2 (tenancy) and 0.7 (seed loader) replace this with a lookup through the
 * tenancy API. Values mirror seed/tenants/*.json; tenant-registry.test.ts fails if they drift.
 * Status is SETUP for both, so the DRAFT watermark shows (CLAUDE.md §2.11).
 */
export const TENANTS: readonly TenantShellConfig[] = [
  {
    code: "TMC",
    subdomain: "tmc",
    nameEn: "Thane Municipal Corporation",
    nameMr: "ठाणे महानगरपालिका",
    productNameEn: "TMC – Pension Point",
    productNameMr: "ठाणे मनपा – पेन्शन पॉइंट",
    defaultLang: "en",
    status: "SETUP",
    branding: {
      primary: "#0A3A5E",
      secondary: "#0A6BA8",
      accent: "#F5C518",
      accent2: "#E8792B",
      background: "#F6F4EE",
    },
    logoSrc: "/tenants/tmc/logo.png",
  },
  {
    code: "KMC",
    subdomain: "kmc",
    nameEn: "Kolhapur Municipal Corporation",
    nameMr: "कोल्हापूर महानगरपालिका",
    productNameEn: "KMC – Pension Point",
    productNameMr: "कोल्हापूर मनपा – पेन्शन पॉइंट",
    defaultLang: "en",
    status: "SETUP",
    branding: {
      primary: "#5B1A1A",
      secondary: "#A23B2A",
      accent: "#E3A21A",
      accent2: "#2E6B4F",
      background: "#F7F3EC",
    },
    logoSrc: "/tenants/kmc/logo.svg",
  },
];
