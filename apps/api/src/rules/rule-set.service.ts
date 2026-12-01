/**
 * Loads the tenant's eligible rule revisions for the rules engine (CLAUDE.md §2.2): the
 * platform baseline's ACTIVE revisions and rate tables plus the tenant's ACTIVE overrides,
 * through the SECURITY DEFINER function pp_tenant_rule_revisions (migration 0400). A tenant
 * override replaces the baseline for the same key and category. The engine then resolves by
 * the statutory event date. The rules workbench (story 1.7) adds GR adoption on top.
 */
import { Inject, Injectable } from "@nestjs/common";
import { RATE_TABLE_RULE_KEYS, RuleSet, type RuleRevision } from "@pp/rules-engine";
import { TenantDb } from "../tenancy/tenant-db.service";

interface Row {
  id: string;
  source: "BASELINE" | "TENANT";
  rule_key: string;
  category: string | null;
  value: unknown;
  effective_from: string;
  effective_to: string | null;
}

@Injectable()
export class RuleSetService {
  constructor(@Inject(TenantDb) private readonly db: TenantDb) {}

  async revisions(): Promise<RuleRevision[]> {
    const rows = await this.db.query<Row>(
      `SELECT id, source, rule_key, category, value, effective_from::text AS effective_from,
              effective_to::text AS effective_to
         FROM pp_tenant_rule_revisions()`,
    );
    const overridden = new Set(
      rows.filter((r) => r.source === "TENANT").map((r) => `${r.rule_key}|${r.category ?? "*"}`),
    );
    const out: RuleRevision[] = [];
    for (const r of rows) {
      let key = r.rule_key;
      if (key.startsWith("TABLE:")) {
        const mapped = RATE_TABLE_RULE_KEYS[key.slice(6)];
        if (!mapped) continue;
        key = mapped;
      }
      if (r.source === "BASELINE" && overridden.has(`${key}|${r.category ?? "*"}`)) continue;
      out.push({
        id: r.id,
        rule_key: key,
        category: r.category,
        value: r.value,
        effective_from: r.effective_from,
        effective_to: r.effective_to,
      });
    }
    return out;
  }

  /** RuleSet for a statutory event date (date of retirement/death, or the payment month). */
  async forEvent(eventDate: string, category?: string): Promise<RuleSet> {
    return RuleSet.fromRevisions(await this.revisions(), {
      eventDate,
      ...(category ? { category } : {}),
    });
  }
}
