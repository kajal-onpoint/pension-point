/** Enumerations shared by API, web and engines. Mirrored as Postgres enums or check constraints. */
export const LANGUAGES = ["en", "mr"] as const;
export type Language = (typeof LANGUAGES)[number];

export const PENSION_CATEGORIES = [
  "SUPERANNUATION",
  "RETIRING",
  "INVALID",
  "COMPENSATION",
  "COMPULSORY",
  "COMPASSIONATE",
  "FAMILY",
  "PROVISIONAL",
] as const;
export type PensionCategory = (typeof PENSION_CATEGORIES)[number];

export const RULE_STATUSES = ["CONFIRMED_OBS", "CANDIDATE", "TO_CONFIRM"] as const;
export type RuleStatus = (typeof RULE_STATUSES)[number];

export const TENANT_STATUSES = ["SETUP", "UAT", "LIVE", "SUSPENDED"] as const;
export type TenantStatus = (typeof TENANT_STATUSES)[number];

export const AUDIT_ACTOR_TYPES = [
  "USER",
  "PLATFORM_USER",
  "PENSIONER",
  "SYSTEM",
  "ANONYMOUS",
] as const;
export type AuditActorType = (typeof AUDIT_ACTOR_TYPES)[number];
