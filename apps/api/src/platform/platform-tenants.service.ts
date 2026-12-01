import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { Pool, PoolClient } from "pg";
import {
  bodyTypePresetSchema,
  canTransition,
  changeTenantStatusRequestSchema,
  checkTenantSetup,
  createTenantRequestSchema,
  resolveTenantSetup,
  transitionNeedsReason,
  type BaselineRef,
  type TenantStatus,
} from "@pp/shared";

import { PG_POOL } from "../db/db.module";
import type { RequestMeta } from "../tenancy/request-context";
import { TenantResolver } from "../tenancy/tenant-resolver.service";

export interface TenantSummary {
  id: string;
  code: string;
  nameEn: string;
  nameMr: string;
  type: string;
  district: string | null;
  status: TenantStatus;
  presetVersion: number | null;
  goLiveDate: string | null;
}

interface Row {
  id: string;
  code: string;
  name_en: string;
  name_mr: string;
  type: string;
  district: string | null;
  status: TenantStatus;
  preset_version: number | null;
  go_live_date: string | null;
}

const toSummary = (r: Row): TenantSummary => ({
  id: r.id,
  code: r.code,
  nameEn: r.name_en,
  nameMr: r.name_mr,
  type: r.type,
  district: r.district,
  status: r.status,
  presetVersion: r.preset_version,
  goLiveDate: r.go_live_date,
});

const invalid = (details: unknown): BadRequestException =>
  new BadRequestException({
    code: "validation.failed",
    message: "errors.validation.failed",
    details,
  });

/**
 * Platform tenant administration (PP-1-1, PP-1-2). Runs without tenant context; every write
 * goes through an audited SECURITY DEFINER function (0202), never direct table access.
 */
@Injectable()
export class PlatformTenantsService {
  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    @Inject(TenantResolver) private readonly resolver: TenantResolver,
  ) {}

  async list(): Promise<TenantSummary[]> {
    const { rows } = await this.pool.query<Row>(
      "SELECT id, code, name_en, name_mr, type, district, status, preset_version, to_char(go_live_date, 'YYYY-MM-DD') AS go_live_date FROM pp_platform_list_tenants()",
    );
    return rows.map(toSummary);
  }

  async get(id: string): Promise<TenantSummary & { liveChecklist: Record<string, boolean> }> {
    const t = (await this.list()).find((x) => x.id === id);
    if (!t)
      throw new NotFoundException({ code: "tenant.not_found", message: "errors.tenant.not_found" });
    const { rows } = await this.pool.query<{ c: Record<string, boolean> }>(
      "SELECT pp_platform_tenant_live_checklist($1) AS c",
      [id],
    );
    return { ...t, liveChecklist: rows[0]!.c };
  }

  /** Creates the tenant, applies its body-type preset on the baseline, in one transaction. */
  async create(body: unknown, actorId: string, meta: RequestMeta): Promise<TenantSummary> {
    const parsed = createTenantRequestSchema.safeParse(body);
    if (!parsed.success) throw invalid(parsed.error.issues);
    const t = parsed.data.tenant;
    const identity = {
      ...t,
      subdomain: t.code.toLowerCase(),
      baseline: "maharashtra-mcs-1982" as const,
    };

    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const preset = await this.preset(client, t.type);
      const ref = await this.baselineRef(client);
      const setup = resolveTenantSetup({ tenant: identity }, preset);
      const problems = checkTenantSetup(setup, ref);
      if (problems.length > 0) throw invalid(problems);
      let id: string;
      try {
        const r = await client.query<{ id: string }>(
          "SELECT pp_platform_create_tenant($1::jsonb, $2::jsonb, $3, NULL, $4, $5) AS id",
          [
            JSON.stringify(identity),
            JSON.stringify(setup),
            actorId,
            meta.ip ?? null,
            meta.userAgent?.slice(0, 512) ?? null,
          ],
        );
        id = r.rows[0]!.id;
      } catch (e) {
        if ((e as { code?: string }).code === "23505") {
          throw new ConflictException({
            code: "tenant.code_taken",
            message: "errors.tenant.code_taken",
          });
        }
        throw e;
      }
      // First Tenant Admin invite (PP-1-1): wired once UsersService.createInvite lands (0.4/0.5).
      await client.query("COMMIT");
      this.resolver.invalidate();
      return (await this.list()).find((x) => x.id === id)!;
    } catch (e) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw e;
    } finally {
      client.release();
    }
  }

  async setStatus(
    id: string,
    body: unknown,
    actorId: string,
    meta: RequestMeta,
  ): Promise<TenantSummary> {
    const parsed = changeTenantStatusRequestSchema.safeParse(body);
    if (!parsed.success) throw invalid(parsed.error.issues);
    const { status, reason } = parsed.data;
    const current = (await this.list()).find((x) => x.id === id);
    if (!current)
      throw new NotFoundException({ code: "tenant.not_found", message: "errors.tenant.not_found" });
    if (!canTransition(current.status, status)) {
      throw new BadRequestException({
        code: "tenant.transition_invalid",
        message: "errors.tenant.transition_invalid",
        details: { from: current.status, to: status },
      });
    }
    // Enforced here and again in SQL (CLAUDE.md §2.7).
    if (transitionNeedsReason(current.status, status) && !reason) {
      throw new BadRequestException({ code: "reason.required", message: "errors.reason.required" });
    }
    if (status === "LIVE") {
      const { liveChecklist } = await this.get(id);
      const missing = Object.entries(liveChecklist)
        .filter(([, ok]) => !ok)
        .map(([k]) => k);
      if (missing.length > 0) {
        throw new BadRequestException({
          code: "tenant.live_checklist_incomplete",
          message: "errors.tenant.live_checklist_incomplete",
          details: { missing },
        });
      }
    }
    await this.pool.query("SELECT pp_platform_set_tenant_status($1, $2, $3, $4, $5, $6)", [
      id,
      status,
      actorId,
      reason ?? null,
      meta.ip ?? null,
      meta.userAgent?.slice(0, 512) ?? null,
    ]);
    this.resolver.invalidate();
    return { ...current, status };
  }

  private async preset(client: PoolClient, bodyType: string) {
    const { rows } = await client.query<{ p: unknown }>("SELECT pp_platform_get_preset($1) AS p", [
      bodyType,
    ]);
    if (!rows[0]?.p) throw invalid([`No preset loaded for ${bodyType}; run pnpm db:seed`]);
    return bodyTypePresetSchema.parse(rows[0].p);
  }

  private async baselineRef(client: PoolClient): Promise<BaselineRef> {
    const { rows } = await client.query<{ r: BaselineRef | null }>(
      "SELECT pp_platform_baseline_ref() AS r",
    );
    if (!rows[0]?.r) throw invalid(["Baseline not loaded; run pnpm db:seed"]);
    return rows[0].r;
  }
}
