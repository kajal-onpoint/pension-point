import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  TENANT_STATUSES,
  TENANT_TRANSITIONS,
  canTransition,
  createTenantRequestSchema,
  transitionNeedsReason,
} from "./index.js";

describe("tenant lifecycle", () => {
  it("SETUP -> UAT -> LIVE, and LIVE can only be suspended", () => {
    expect(canTransition("SETUP", "UAT")).toBe(true);
    expect(canTransition("UAT", "LIVE")).toBe(true);
    expect(canTransition("SETUP", "LIVE")).toBe(false);
    expect(TENANT_TRANSITIONS.LIVE).toEqual(["SUSPENDED"]);
  });

  it("suspending and stepping back need a reason", () => {
    expect(transitionNeedsReason("LIVE", "SUSPENDED")).toBe(true);
    expect(transitionNeedsReason("UAT", "SETUP")).toBe(true);
    expect(transitionNeedsReason("SUSPENDED", "LIVE")).toBe(true);
    expect(transitionNeedsReason("SETUP", "UAT")).toBe(false);
  });

  it("matches the transition list in pp_platform_set_tenant_status", () => {
    const sql = readFileSync(
      join(
        import.meta.dirname,
        "..",
        "..",
        "..",
        "db",
        "migrations",
        "0202_platform_tenant_fns.sql",
      ),
      "utf8",
    );
    const pairs = [...sql.matchAll(/\('([A-Z]+)', '([A-Z]+)'\)/g)].map((m) => `${m[1]}>${m[2]}`);
    const ts = TENANT_STATUSES.flatMap((f) => TENANT_TRANSITIONS[f].map((t) => `${f}>${t}`));
    expect(new Set(pairs)).toEqual(new Set(ts));
  });
});

describe("createTenantRequestSchema", () => {
  const ok = {
    tenant: {
      code: "SMC",
      name_en: "Synthetic Municipal Council",
      name_mr: "कृत्रिम नगरपरिषद",
      type: "MUNICIPAL_COUNCIL",
      district: "Sangli",
      branding: {
        primary: "#000000",
        secondary: "#111111",
        accent: "#222222",
        accent2: "#333333",
        background: "#FFFFFF",
      },
    },
    firstAdmin: { name: "Synthetic Admin", username: "smc.admin", email: "admin@example.test" },
  };
  it("requires the first Tenant Admin", () => {
    const { firstAdmin: _omit, ...noAdmin } = ok;
    expect(createTenantRequestSchema.safeParse(noAdmin).success).toBe(false);
  });
  it("accepts a minimal request and defaults language and FY start", () => {
    const r = createTenantRequestSchema.parse(ok);
    expect(r.tenant.default_lang).toBe("en");
    expect(r.tenant.fy_start_month).toBe(4);
  });
  it("rejects a body type outside Maharashtra local bodies", () => {
    expect(
      createTenantRequestSchema.safeParse({ tenant: { ...ok.tenant, type: "DEPARTMENT" } }).success,
    ).toBe(false);
  });
  it("drops a client-sent tenant id", () => {
    const r = createTenantRequestSchema.parse({
      ...ok,
      tenant: { ...ok.tenant, id: "x", tenant_id: "y" },
    });
    expect(r.tenant).not.toHaveProperty("tenant_id");
  });
});
