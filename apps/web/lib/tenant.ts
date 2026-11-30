import { subdomainFromHost } from "@pp/shared";
import { TENANTS, type TenantShellConfig } from "./tenant-registry";

/** Tenant used on bare localhost and preview URLs that carry no tenant subdomain. */
const DEV_FALLBACK = "tmc";

/**
 * Resolve the tenant for the shell from the request host (tmc.pensionpoint.in,
 * tmc.localhost:3000). Never from the client body or a query string (CLAUDE.md §2.1).
 * `?tenant=` style overrides are deliberately not supported.
 */
export function resolveTenant(host: string | null | undefined): TenantShellConfig {
  const sub = host ? subdomainFromHost(host) : null;
  const found = TENANTS.find((t) => t.subdomain === sub);
  if (found) return found;
  const fallback = TENANTS.find((t) => t.subdomain === DEV_FALLBACK);
  if (!fallback) throw new Error("Tenant registry has no fallback tenant");
  return fallback;
}
