"use client";

import { formatDate, Money } from "@pp/ui";

/** Uses formatDate when the bound UI package is older than source (DD/MM/YYYY). */
function tryFormatDate(value: string): string {
  const s = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}/.test(s)) return value;
  try {
    return formatDate(s);
  } catch {
    return value;
  }
}
import { useTranslations } from "next-intl";

export interface CalcStepView {
  id: string;
  label: string;
  formula: string;
  inputs?: Record<string, string>;
  params?: { key: string; value: unknown; revision_id?: string }[];
  result: string;
  note?: string;
}

/** Y-M-D period or engine text like `25y 3m 0d`. */
export function formatServicePeriod(
  value: unknown,
  t: (key: string, values?: Record<string, number | string>) => string,
): string {
  if (value == null) return "—";
  if (typeof value === "string") {
    const m = value.match(/^(\d+)y\s+(\d+)m\s+(\d+)d$/);
    if (m) return t("ymd", { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) });
    return value;
  }
  if (typeof value === "object" && value !== null && "years" in value) {
    const p = value as { years: number; months: number; days: number };
    return t("ymd", { y: p.years, m: p.months, d: p.days });
  }
  return String(value);
}

export function humanizeToken(raw: string): string {
  return raw
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

export function formatCalcFieldValue(_key: string, value: string): string {
  if (!value) return "—";
  return tryFormatDate(value);
}

export function formatCalcValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string") return tryFormatDate(value);
  if (typeof value === "number") return String(value);
  if (Array.isArray(value)) {
    if (value.length === 0) return "—";
    const first = value[0];
    if (first && typeof first === "object" && first !== null && "code" in first) {
      return `${value.length} configured entries`;
    }
    return value.map((x) => formatCalcValue(x)).join("; ");
  }
  if (typeof value === "object") {
    const o = value as Record<string, unknown>;
    if (typeof o.code === "string" && typeof o.qualifying === "boolean") {
      return `${o.code} (${o.qualifying ? "qualifying" : "non-qualifying"})`;
    }
    if (Object.keys(o).length <= 4) {
      return Object.entries(o)
        .map(([k, v]) => `${humanizeToken(k)}: ${formatCalcValue(v)}`)
        .join("; ");
    }
    try {
      const s = JSON.stringify(value);
      return s.length > 120 ? `${s.slice(0, 117)}…` : s;
    } catch {
      return "—";
    }
  }
  return String(value);
}

function isRupeeAmount(text: string): boolean {
  const s = text.trim();
  return /^-?\d+(\.\d{1,2})?$/.test(s);
}

function CalcResult({ value }: { value: string }) {
  const asDate = tryFormatDate(value);
  if (asDate !== value) {
    return <span className="tabular font-semibold text-ink">{asDate}</span>;
  }
  if (isRupeeAmount(value)) {
    return (
      <span className="font-semibold">
        <Money amount={value} paise={value.includes(".") && !value.endsWith(".00")} />
      </span>
    );
  }
  return <span className="tabular font-semibold text-ink">{value || "—"}</span>;
}

export function formatBlockedCode(
  code: string | null | undefined,
  t: (key: string) => string,
  has: (key: string) => boolean,
): string {
  if (!code) return "";
  const full = `calc.blocked.${code}`;
  if (has(full)) return t(full);
  const prefix = code.split(":")[0] ?? code;
  const partial = `calc.blocked.${prefix}`;
  if (has(partial)) return t(partial);
  return code.replaceAll("_", " ").replace(":", " — ");
}

export function CalcStepsPanel({ steps }: { steps: CalcStepView[] }) {
  const t = useTranslations("wf");
  const tRules = useTranslations("admin");

  const ruleLabel = (key: string) => {
    const rk = `rules.key.${key}`;
    return tRules.has(rk) ? tRules(rk) : humanizeToken(key);
  };

  const inputLabel = (key: string) => {
    const ik = `calc.input.${key}`;
    return t.has(ik) ? t(ik) : humanizeToken(key);
  };

  return (
    <ol className="flex flex-col gap-3">
      {steps.map((st, index) => (
        <li
          key={st.id}
          className="rounded-lg border border-line bg-surface p-4 shadow-sm"
        >
          <div className="mb-2 flex flex-wrap items-baseline gap-2">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand/15 text-xs font-bold text-brand">
              {index + 1}
            </span>
            <h4 className="text-base font-semibold text-ink">{st.label}</h4>
            {st.id && st.id !== st.label.toLowerCase().replace(/\s+/g, "_") ? (
              <span className="text-xs text-ink-muted">({humanizeToken(st.id)})</span>
            ) : null}
          </div>
          <p className="mb-3 text-sm leading-relaxed text-ink-muted">{st.formula}</p>
          {st.inputs && Object.keys(st.inputs).length > 0 ? (
            <dl className="mb-3 grid gap-x-4 gap-y-1 border-l-2 border-brand/20 pl-3 text-sm sm:grid-cols-2">
              {Object.entries(st.inputs).map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-ink-muted">{inputLabel(k)}</dt>
                  <dd className="font-medium tabular-nums">{formatCalcFieldValue(k, v)}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {st.params && st.params.length > 0 ? (
            <div className="mb-3 rounded-md bg-sunken/80 px-3 py-2 text-sm">
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                {t("calcParams")}
              </p>
              <ul className="flex flex-col gap-1">
                {st.params.map((p) => (
                  <li key={`${p.key}-${p.revision_id ?? ""}`} className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
                    <span className="min-w-40 font-medium text-ink">{ruleLabel(p.key)}</span>
                    <span className="text-ink-muted sm:flex-1">{formatCalcValue(p.value)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="flex flex-wrap items-baseline gap-2 border-t border-line pt-2">
            <span className="text-sm font-medium text-ink-muted">{t("calcResult")}</span>
            <CalcResult value={st.result} />
          </div>
          {st.note ? <p className="mt-2 text-xs leading-relaxed text-ink-muted">{st.note}</p> : null}
        </li>
      ))}
    </ol>
  );
}