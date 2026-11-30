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

/** Maharashtra local-body types (D-16, ADR-005). Each has one body-type preset. */
export const BODY_TYPES = [
  "MUNICIPAL_CORPORATION",
  "MUNICIPAL_COUNCIL",
  "NAGAR_PANCHAYAT",
  "ZILLA_PARISHAD",
] as const;
export type BodyType = (typeof BODY_TYPES)[number];

/** How pensions reach the bank: own fund through a bank, or through the district treasury (ZP). */
export const PAYMENT_ROUTES = ["OWN_FUND_BANK", "TREASURY"] as const;
export type PaymentRoute = (typeof PAYMENT_ROUTES)[number];

/** Lifecycle of a rule revision (docs/02, CLAUDE.md §2.2). Seeds only create DRAFT or ACTIVE. */
export const REVISION_STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "ACTIVE",
  "SUPERSEDED",
  "REJECTED",
] as const;
export type RevisionStatus = (typeof REVISION_STATUSES)[number];
export const AUDIT_ACTOR_TYPES = [
  "USER",
  "PLATFORM_USER",
  "PENSIONER",
  "SYSTEM",
  "ANONYMOUS",
] as const;
export type AuditActorType = (typeof AUDIT_ACTOR_TYPES)[number];
