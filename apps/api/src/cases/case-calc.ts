/**
 * Builds the rules-engine input from a case record and summarises the result. Pure, so it is
 * unit-tested without a database. No pension figure is computed here: the engine does that
 * from rule revisions (CLAUDE.md §2.2, §2.3).
 */
import type { CaseInput as EngineCaseInput } from "@pp/rules-engine";

export interface CaseRecord {
  category: string;
  date_of_birth: string;
  date_of_joining: string;
  event_date: string;
  pay: { last_pay?: string | number; monthly_pay?: (string | number)[] | null };
  service: { breaks?: { from: string; to: string; type: string }[] };
  commutation_pct: string | null;
  commutation_payment_date: string | null;
  family: { death_type?: "IN_SERVICE" | "AFTER_RETIREMENT"; date_of_death?: string };
}

export function engineInput(c: CaseRecord): EngineCaseInput {
  const lastPay = c.pay.last_pay ?? 0;
  const monthly = c.pay.monthly_pay?.length === 10 ? c.pay.monthly_pay : Array(10).fill(lastPay);
  const input: EngineCaseInput = {
    category: c.category,
    service: {
      date_of_joining: c.date_of_joining,
      date_of_retirement: c.event_date,
      ...(c.service.breaks?.length ? { breaks: c.service.breaks } : {}),
    },
    pay: { last_pay: lastPay, monthly_pay: monthly },
  };
  if (c.category === "FAMILY") {
    input.death = {
      date_of_death: c.family.date_of_death ?? c.event_date,
      employee_dob: c.date_of_birth,
      death_type: c.family.death_type ?? "IN_SERVICE",
    };
  } else if (c.commutation_pct && Number(c.commutation_pct) > 0) {
    input.commutation = {
      requested_pct: c.commutation_pct,
      date_of_birth: c.date_of_birth,
      reference_date: c.event_date,
      ...(c.commutation_payment_date ? { payment_date: c.commutation_payment_date } : {}),
    };
  }
  return input;
}

/** Headline figures for lists, conditions (calc.*) and hooks. Strings, never floats. */
export interface CalcSummary {
  qualifying_service_years: string | null;
  half_year_units: number | null;
  pensionable_pay: string | null;
  basic_pension: string | null;
  gratuity: string | null;
  commutation_lump_sum: string | null;
  commuted_portion: string | null;
  residual_pension: string | null;
  reduction_from: string | null;
  restoration_date: string | null;
  enhanced_family_pension: string | null;
  ordinary_family_pension: string | null;
  enhanced_until: string | null;
}

const s = (v: unknown): string | null => (v === undefined || v === null ? null : String(v));

export function summarise(outputs: Record<string, unknown>): CalcSummary {
  const o = outputs as {
    qualifying_service_years?: unknown;
    half_year_units?: number;
    pensionable_pay?: unknown;
    pension?: { basic_pension?: unknown; eligible?: boolean };
    gratuity?: { gratuity?: unknown };
    commutation?: {
      lump_sum?: unknown;
      commuted_portion?: unknown;
      residual_pension?: unknown;
      reduction_from?: string;
      restoration_date?: string;
    };
    family_pension?: { enhanced_fp?: unknown; ordinary_fp?: unknown; enhanced_until?: string };
  };
  return {
    qualifying_service_years: s(o.qualifying_service_years),
    half_year_units: o.half_year_units ?? null,
    pensionable_pay: s(o.pensionable_pay),
    basic_pension:
      o.pension?.eligible === false
        ? "0"
        : s(o.pension?.basic_pension ?? o.family_pension?.enhanced_fp),
    gratuity: s(o.gratuity?.gratuity),
    commutation_lump_sum: s(o.commutation?.lump_sum),
    commuted_portion: s(o.commutation?.commuted_portion),
    residual_pension: s(o.commutation?.residual_pension),
    reduction_from: o.commutation?.reduction_from ?? null,
    restoration_date: o.commutation?.restoration_date ?? null,
    enhanced_family_pension: s(o.family_pension?.enhanced_fp),
    ordinary_family_pension: s(o.family_pension?.ordinary_fp),
    enhanced_until: o.family_pension?.enhanced_until ?? null,
  };
}
