"use client";

/**
 * Building blocks of the configurable intake form (story 1.10, D-19). A field is shown only
 * when the tenant's intake configuration shows it, marked required for the configured
 * categories, labelled with the tenant's own wording when it has one, and shows the readiness
 * issue the API reported for it.
 */
import { isRequired, isVisible, type IntakeConfig, type ReadinessIssue } from "@pp/shared";
import { Button, Field, Input, Select, Textarea } from "@pp/ui";
import { Plus, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { createContext, useContext, type ReactNode } from "react";

export interface IntakeCtx {
  config: IntakeConfig | null;
  category: string;
  issues: ReadinessIssue[];
  readOnly: boolean;
  /** document type code → display name, for issue messages */
  docNames: Record<string, string>;
}
export const IntakeContext = createContext<IntakeCtx>({
  config: null,
  category: "SUPERANNUATION",
  issues: [],
  readOnly: false,
  docNames: {},
});
export const useIntake = () => useContext(IntakeContext);

export const fid = (key: string) => `in-${key.replace(/\./g, "-")}`;

/** Label of an intake field: tenant wording, else the product's translation. */
export function useFieldLabel() {
  const t = useTranslations("intake.f");
  const locale = useLocale();
  const { config } = useIntake();
  return (key: string, fallbackKey?: string): string => {
    const own = config?.fields[key]?.label;
    if (own) return (locale === "mr" && own.mr) || own.en;
    const k = fallbackKey ?? key;
    return t.has(k) ? t(k) : k;
  };
}

/** Text of a readiness issue. */
export function useIssueText() {
  const t = useTranslations("intake");
  const label = useFieldLabel();
  const { docNames } = useIntake();
  return (i: ReadinessIssue): string => {
    const params: Record<string, string | number> = { ...(i.params ?? {}) };
    if (i.code === "required") {
      const key = i.field.replace(/\.\d+\./, ".");
      params.field = label(i.field, t.has(`f.${key}`) ? key : undefined);
      if (i.params?.gr)
        return `${t("ready.required", params)} (${t("requiredByGr", { gr: String(i.params.gr) })})`;
    }
    if (i.code === "documentMissing")
      params.name = docNames[String(i.params?.code)] ?? String(i.params?.code);
    return t.has(`ready.${i.code}`) ? t(`ready.${i.code}`, params) : i.code;
  };
}

type Kind = "text" | "date" | "number" | "select" | "bool" | "textarea" | "month";

export interface FProps {
  /** intake field key, e.g. "personal.heightCm" (visibility, required, label) */
  k: string;
  value: string | number | boolean | null | undefined;
  onChange: (v: string | number | boolean | null) => void;
  kind?: Kind;
  options?: readonly string[];
  /** translation prefix for option labels, e.g. "intake.enum.SCHEME" */
  optionLabels?: string;
  /** label override key under intake.f (for derived keys like "case.eventDateDeath") */
  labelKey?: string;
  hint?: ReactNode;
  /** force required even when config does not say so (core case fields) */
  required?: boolean;
  /** visibility key when it differs from `k` (sub-fields of a configured group) */
  showKey?: string;
  className?: string;
  maxLength?: number;
  inputMode?: "numeric" | "decimal" | "text" | "tel" | "email";
}

/** One configurable field. Renders nothing when the tenant hides it. */
export function F(p: FProps) {
  const ctx = useIntake();
  const t = useTranslations();
  const label = useFieldLabel();
  const issueText = useIssueText();
  const showKey = p.showKey ?? p.k;
  if (ctx.config && !isVisible(ctx.config, showKey)) return null;
  const required =
    p.required ?? (ctx.config ? isRequired(ctx.config, showKey, ctx.category) : false);
  const issue = ctx.issues.find((i) => i.field === p.k && i.severity === "error");
  const id = fid(p.k);
  const kind = p.kind ?? "text";
  const str = p.value === null || p.value === undefined ? "" : String(p.value);
  const set = (raw: string) => {
    if (kind === "number") p.onChange(raw === "" ? null : Number(raw));
    else p.onChange(raw === "" ? null : raw);
  };
  let control: ReactNode;
  if (kind === "select" || kind === "bool") {
    const opts = kind === "bool" ? ["true", "false"] : (p.options ?? []);
    control = (
      <Select
        value={str}
        disabled={ctx.readOnly}
        onChange={(e) => {
          const v = e.target.value;
          if (kind === "bool") p.onChange(v === "" ? null : v === "true");
          else p.onChange(v === "" ? null : v);
        }}
      >
        <option value="">{t("wf.f.choose")}</option>
        {opts.map((o) => (
          <option key={o} value={o}>
            {kind === "bool"
              ? t(o === "true" ? "intake.yes" : "intake.no")
              : p.optionLabels && t.has(`${p.optionLabels}.${o}`)
                ? t(`${p.optionLabels}.${o}`)
                : o}
          </option>
        ))}
      </Select>
    );
  } else if (kind === "textarea") {
    control = (
      <Textarea value={str} readOnly={ctx.readOnly} onChange={(e) => set(e.target.value)} />
    );
  } else {
    control = (
      <Input
        type={kind === "date" ? "date" : kind === "month" ? "month" : "text"}
        inputMode={p.inputMode ?? (kind === "number" ? "decimal" : undefined)}
        value={kind === "month" ? str.slice(0, 7) : str}
        readOnly={ctx.readOnly}
        maxLength={p.maxLength}
        onChange={(e) =>
          set(kind === "month" && e.target.value ? `${e.target.value}-01` : e.target.value)
        }
      />
    );
  }
  return (
    <Field
      id={id}
      label={label(p.k, p.labelKey)}
      required={required}
      hint={p.hint}
      error={issue ? issueText(issue) : undefined}
      className={p.className}
    >
      {control}
    </Field>
  );
}

/** A titled group of fields inside a step. */
export function Group({
  title,
  hint,
  children,
  show = true,
}: {
  title: string;
  hint?: ReactNode;
  children: ReactNode;
  show?: boolean;
}) {
  if (!show) return null;
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-1 text-lg font-semibold">{title}</legend>
      {hint ? <p className="-mt-2 text-sm text-ink-muted">{hint}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{children}</div>
    </fieldset>
  );
}

// ---------------------------------------------------------------- repeating rows

export interface Column<R> {
  name: keyof R & string;
  kind?: Kind;
  options?: readonly string[];
  optionLabels?: string;
  /** option value → label, when labels come from data (e.g. break types) */
  optionText?: Record<string, string>;
  width?: string;
  required?: boolean;
}

/**
 * Editable table for repeating data (service periods, breaks, pay months, family…). Each row is
 * a plain object; issues for `<prefix>.<index>.<column>` are shown on the cell.
 */
export function Rows<R extends Record<string, unknown>>({
  k,
  title,
  hint,
  rows,
  columns,
  onChange,
  blank,
  issuePrefix,
  footer,
  actions,
}: {
  /** intake field key that controls visibility, e.g. "service.periods" */
  k: string;
  title: string;
  hint?: ReactNode;
  rows: R[];
  columns: Column<R>[];
  onChange: (rows: R[]) => void;
  blank: () => R;
  issuePrefix?: string;
  footer?: ReactNode;
  actions?: ReactNode;
}) {
  const ctx = useIntake();
  const t = useTranslations();
  const issueText = useIssueText();
  if (ctx.config && !isVisible(ctx.config, k)) return null;
  const required = ctx.config ? isRequired(ctx.config, k, ctx.category) : false;
  const prefix = issuePrefix ?? k;
  const tableIssues = ctx.issues.filter((i) => i.field === k && i.severity === "error");
  const update = (i: number, name: string, v: unknown) =>
    onChange(rows.map((r, j) => (j === i ? ({ ...r, [name]: v } as R) : r)));
  return (
    <section className="flex flex-col gap-3" aria-labelledby={`${fid(k)}-title`} id={fid(k)}>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-64 flex-[1_1_20rem]">
          <h3 id={`${fid(k)}-title`} className="text-lg font-semibold">
            {title}
            {required ? <span className="ml-1 text-status-bad">*</span> : null}
          </h3>
          {hint ? <p className="text-sm text-ink-muted">{hint}</p> : null}
        </div>
        {actions && !ctx.readOnly ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
        {!ctx.readOnly ? (
          <Button type="button" variant="outline" onClick={() => onChange([...rows, blank()])}>
            <Plus aria-hidden className="size-4" /> {t("intake.add")}
          </Button>
        ) : null}
      </div>
      {tableIssues.map((i) => (
        <p key={i.code} role="alert" className="text-sm font-medium text-status-bad">
          {issueText(i)}
        </p>
      ))}
      {rows.length === 0 ? (
        <p className="rounded-md border border-dashed border-line p-3 text-ink-muted">
          {t("intake.noRows")}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-line">
          <table className="w-full min-w-max text-sm">
            <thead className="bg-sunken text-left">
              <tr>
                <th className="px-2 py-2 font-semibold">#</th>
                {columns.map((c) => (
                  <th key={c.name} scope="col" className="px-2 py-2 font-semibold">
                    {t(`intake.col.${c.name}` as "intake.title")}
                    {c.required ? <span className="ml-0.5 text-status-bad">*</span> : null}
                  </th>
                ))}
                {!ctx.readOnly ? <th className="sr-only">{t("intake.remove")}</th> : null}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t border-line align-top">
                  <td className="px-2 py-2 tabular text-ink-muted">{i + 1}</td>
                  {columns.map((c) => {
                    const issue = ctx.issues.find(
                      (x) => x.field === `${prefix}.${i}.${c.name}` && x.severity === "error",
                    );
                    const v = r[c.name];
                    const label = `${t(`intake.col.${c.name}` as "intake.title")} ${i + 1}`;
                    return (
                      <td
                        key={c.name}
                        className="px-1 py-1"
                        style={{ minWidth: c.width ?? "8rem" }}
                      >
                        <Cell
                          col={c}
                          value={v}
                          label={label}
                          readOnly={ctx.readOnly}
                          invalid={!!issue}
                          onChange={(nv) => update(i, c.name, nv)}
                        />
                        {issue ? (
                          <span className="block text-xs text-status-bad">{issueText(issue)}</span>
                        ) : null}
                      </td>
                    );
                  })}
                  {!ctx.readOnly ? (
                    <td className="px-1 py-1">
                      <Button
                        type="button"
                        variant="ghost"
                        aria-label={`${t("intake.remove")} ${i + 1}`}
                        onClick={() => onChange(rows.filter((_, j) => j !== i))}
                      >
                        <Trash2 aria-hidden className="size-4" />
                      </Button>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {footer}
    </section>
  );
}

function Cell<R>({
  col,
  value,
  label,
  readOnly,
  invalid,
  onChange,
}: {
  col: Column<R>;
  value: unknown;
  label: string;
  readOnly: boolean;
  invalid: boolean;
  onChange: (v: unknown) => void;
}) {
  const t = useTranslations();
  const kind = col.kind ?? "text";
  const str = value === null || value === undefined ? "" : String(value);
  const cls = "h-10 text-sm";
  if (kind === "bool") {
    return (
      <input
        type="checkbox"
        aria-label={label}
        className="m-2 size-5 accent-brand"
        checked={value === true}
        disabled={readOnly}
        onChange={(e) => onChange(e.target.checked)}
      />
    );
  }
  if (kind === "select") {
    return (
      <Select
        aria-label={label}
        aria-invalid={invalid || undefined}
        className={cls}
        value={str}
        disabled={readOnly}
        onChange={(e) => onChange(e.target.value === "" ? null : e.target.value)}
      >
        <option value="">{t("wf.f.choose")}</option>
        {(col.options ?? []).map((o) => (
          <option key={o} value={o}>
            {col.optionText?.[o] ??
              (col.optionLabels && t.has(`${col.optionLabels}.${o}`)
                ? t(`${col.optionLabels}.${o}`)
                : o)}
          </option>
        ))}
      </Select>
    );
  }
  return (
    <Input
      aria-label={label}
      aria-invalid={invalid || undefined}
      className={cls}
      type={kind === "date" ? "date" : kind === "month" ? "month" : "text"}
      inputMode={kind === "number" ? "decimal" : undefined}
      readOnly={readOnly}
      value={kind === "month" ? str.slice(0, 7) : str}
      onChange={(e) => {
        const raw = e.target.value;
        if (kind === "number") onChange(raw === "" ? null : Number(raw));
        else if (kind === "month") onChange(raw ? `${raw}-01` : null);
        else onChange(raw === "" ? null : raw);
      }}
    />
  );
}
