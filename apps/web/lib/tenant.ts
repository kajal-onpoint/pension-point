import {
  LANGUAGES,
  TENANT_STATUSES,
  subdomainFromHost,
  type Language,
  type TenantStatus,
} from "@pp/shared";
import { DEFAULT_BRANDING, type TenantBranding } from "@pp/ui";
import { cache } from "react";

/** What the web shell needs to brand a request. */
export interface TenantShellConfig {
  code: string;
  nameEn: string;
  nameMr: string;
  productNameEn: string;
  productNameMr: string;
  defaultLang: Language;
  status: TenantStatus;
  branding: TenantBranding;
  logoSrc: string | undefined;
}

/** Tenant used on bare localhost and preview URLs that carry no tenant subdomain. */
const DEV_FALLBACK_CODE = "TMC";

/**
 * Logos are static web assets until tenant uploads to object storage exist (story 1.1).
 * A tenant without one shows no logo.
 */
const LOGOS: Record<string, string> = {
  TMC: "/tenants/tmc/logo.png",
  KMC: "/tenants/kmc/logo.svg",
};

/** Neutral shell when the API is unreachable: never another tenant's branding. */
export const UNAVAILABLE_SHELL: TenantShellConfig = {
  code: "",
  nameEn: "Pension Point",
  nameMr: "पेन्शन पॉइंट",
  productNameEn: "Pension Point",
  productNameMr: "पेन्शन पॉइंट",
  defaultLang: "en",
  status: "SETUP",
  branding: DEFAULT_BRANDING,
  logoSrc: undefined,
};

/** The tenant code a host asks for: its first label, or the dev fallback for bare hosts. */
export function tenantCodeForHost(host: string | null | undefined): string {
  const sub = host ? subdomainFromHost(host) : null;
  return /^[a-z][a-z0-9]{1,9}$/.test(sub ?? "") ? sub!.toUpperCase() : DEV_FALLBACK_CODE;
}

const HEX = /^#[0-9A-Fa-f]{6}$/;

/** Maps GET /api/v1/tenant to the shell config, defending against missing or odd fields. */
export function toShellConfig(body: unknown): TenantShellConfig | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  if (typeof b.code !== "string" || typeof b.nameEn !== "string") return null;
  const raw = (b.branding ?? {}) as Record<string, unknown>;
  const pick = (k: keyof TenantBranding): string =>
    typeof raw[k] === "string" && HEX.test(raw[k] as string)
      ? (raw[k] as string)
      : DEFAULT_BRANDING[k];
  const productNameEn = typeof b.productNameEn === "string" ? b.productNameEn : b.nameEn;
  return {
    code: b.code,
    nameEn: b.nameEn,
    nameMr: typeof b.nameMr === "string" ? b.nameMr : b.nameEn,
    productNameEn,
    productNameMr: typeof b.productNameMr === "string" ? b.productNameMr : productNameEn,
    defaultLang: (LANGUAGES as readonly unknown[]).includes(b.defaultLang)
      ? (b.defaultLang as Language)
      : "en",
    status: (TENANT_STATUSES as readonly unknown[]).includes(b.status)
      ? (b.status as TenantStatus)
      : "SETUP",
    branding: {
      primary: pick("primary"),
      secondary: pick("secondary"),
      accent: pick("accent"),
      accent2: pick("accent2"),
      background: pick("background"),
    },
    logoSrc: LOGOS[b.code],
  };
}

/**
 * Resolve the tenant for the shell through the tenancy API (GET /api/v1/tenant). The code comes
 * from the request host only (CLAUDE.md §2.1); it is sent as X-Tenant-Code because the API's own
 * host is not a tenant host. Cached per request, and for 60 s across requests.
 */
export const getTenantShell = cache(
  async (host: string | null | undefined): Promise<TenantShellConfig> => {
    const code = tenantCodeForHost(host);
    const origin = process.env.API_ORIGIN ?? "http://localhost:4000";
    try {
      const res = await fetch(`${origin}/api/v1/tenant`, {
        headers: { "X-Tenant-Code": code, Accept: "application/json" },
        next: { revalidate: 60 },
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) return UNAVAILABLE_SHELL;
      return toShellConfig(await res.json()) ?? UNAVAILABLE_SHELL;
    } catch {
      return UNAVAILABLE_SHELL;
    }
  },
);
