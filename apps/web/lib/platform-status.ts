import type { TenantStatus } from "@pp/shared";
import type { StatusTone } from "@pp/ui";

/** Tenant lifecycle → the fixed status tones (docs/11 §5). */
export const TENANT_STATUS_TONE: Record<TenantStatus, StatusTone> = {
  SETUP: "draft",
  UAT: "in-progress",
  LIVE: "approved",
  SUSPENDED: "held",
};
