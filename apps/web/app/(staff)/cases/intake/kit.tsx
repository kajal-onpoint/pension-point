"use client";

/**
 * Building blocks of the configurable intake form (story 1.10, D-19). A field is shown only
 * when the tenant's intake configuration shows it, marked required for the configured
 * categories, labelled with the tenant's own wording when it has one, and shows the readiness
 * issue the API reported for it.
 */
import { isRequired, isVisible, type IntakeConfig, type ReadinessIssue } from "@pp/shared";
import { Button, DatePicker, Field, Input, SelectMenu, Textarea, cn } from "@pp/ui";
import { Plus, Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  intakeFieldLocallyValid,
  intakeValueEmpty,
  validateIntakeField,
  validateIntakeTableField,
  type ServiceTableContext,
} from "./intake-field-validation";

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
  /** option value → display label (e.g. department id → name) */
  optionText?: Record<string, string>;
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
  const ti = useTranslations("intake");
  const label = useFieldLabel();
  const issueText = useIssueText();
  const showKey = p.showKey ?? p.k;
  if (ctx.config && !isVisible(ctx.config, showKey)) return null;
  const required =
    p.required ?? (ctx.config ? isRequired(ctx.config, showKey, ctx.category) : false);
  const rawIssue = ctx.issues.find((i) => i.field === p.k && i.severity === "error");
  const id = fid(p.k);
  const kind = p.kind ?? "text";
  const str = p.value === null || p.value === undefined ? "" : String(p.value);
  const [touched, setTouched] = useState(false);
  const [numberDraft, setNumberDraft] = useState<string | null>(null);
  useEffect(() => {
    setNumberDraft(null);
  }, [p.value]);
  const markTouched = () => setTouched(true);
  const effectiveValue =
    kind === "number"
      ? numberDraft !== null && numberDraft !== ""
        ? numberDraft
        : p.value
      : p.value;
  const numberInvalid =
    kind === "number" &&
    numberDraft !== null &&
    numberDraft !== "" &&
    Number.isNaN(Number(numberDraft));
  const showValidation = touched || Boolean(rawIssue) || !intakeValueEmpty(effectiveValue);
  const formatKey =
    showValidation && !numberInvalid ? validateIntakeField(p.k, effectiveValue) : null;
  const formatError = !showValidation
    ? undefined
    : numberInvalid
      ? ti("validate.number")
      : formatKey
        ? ti.has(formatKey)
          ? ti(formatKey)
          : formatKey
        : undefined;
  const emptyRequired = showValidation && required && intakeValueEmpty(effectiveValue);
  const requiredError = emptyRequired ? ti("validate.required") : undefined;
  const hideStaleRequired =
    rawIssue?.code === "required" && intakeFieldLocallyValid(p.k, effectiveValue, required);
  const issue = rawIssue && !hideStaleRequired ? rawIssue : undefined;
  const fieldError = issue ? issueText(issue) : requiredError ?? formatError;
  const set = (raw: string) => {
    setTouched(true);
    if (kind === "number") {
      setNumberDraft(raw);
      if (raw === "") p.onChange(null);
      else {
        const n = Number(raw);
        if (!Number.isNaN(n)) {
          const rounded = Math.round(n * 10) / 10;
          p.onChange(rounded);
        }
      }
      return;
    }
    p.onChange(raw === "" ? null : raw);
  };
  const numberDisplay = kind === "number" && numberDraft !== null ? numberDraft : str;
  let control: ReactNode;
  if (kind === "select" || kind === "bool") {
    const opts = kind === "bool" ? ["true", "false"] : (p.options ?? []);
    const options = opts.map((o) => ({
      value: o,
      label:
        kind === "bool"
          ? t(o === "true" ? "intake.yes" : "intake.no")
          : (p.optionText?.[o] ??
            (p.optionLabels && t.has(`${p.optionLabels}.${o}`)
              ? t(`${p.optionLabels}.${o}`)
              : o)),
    }));
    control = (
      <SelectMenu
        value={str}
        size="sm"
        className="!h-9"
        disabled={ctx.readOnly}
        onBlur={markTouched}
        placeholder={t("wf.f.choose")}
        options={options}
        onChange={(v) => {
          markTouched();
          if (kind === "bool") p.onChange(v === "" ? null : v === "true");
          else p.onChange(v === "" ? null : v);
        }}
      />
    );
  } else if (kind === "date") {
    control = (
      <DatePicker
        value={str}
        disabled={ctx.readOnly}
        className="h-9 text-sm"
        onBlur={markTouched}
        onChange={(iso) => {
          markTouched();
          p.onChange(iso === null ? null : iso);
        }}
      />
    );
  } else if (kind === "month") {
    control = (
      <DatePicker
        mode="month"
        value={str}
        disabled={ctx.readOnly}
        className="h-9 text-sm"
        onBlur={markTouched}
        onChange={(iso) => {
          markTouched();
          p.onChange(iso === null ? null : iso);
        }}
      />
    );
  } else if (kind === "textarea") {
    control = (
      <Textarea
        value={str}
        readOnly={ctx.readOnly}
        className="text-sm"
        onBlur={markTouched}
        onChange={(e) => {
          markTouched();
          set(e.target.value);
        }}
      />
    );
  } else {
    control = (
      <Input
        type="text"
        inputMode={p.inputMode ?? (kind === "number" ? "decimal" : undefined)}
        step={kind === "number" && p.k === "personal.heightCm" ? "0.1" : undefined}
        value={numberDisplay}
        readOnly={ctx.readOnly}
        maxLength={p.maxLength}
        className="h-9 text-sm"
        onBlur={markTouched}
        onChange={(e) => set(e.target.value)}
      />
    );
  }
  const gridAlign = kind !== "textarea";

  return (
    <Field
      id={id}
      label={label(p.k, p.labelKey)}
      required={required}
      hint={p.hint}
      reserveHintSpace={gridAlign}
      compact={gridAlign}
      error={fieldError}
      className={cn(gridAlign ? undefined : "grid-rows-[auto_auto_auto]", p.className)}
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
    <fieldset className="flex flex-col gap-2 rounded-lg border border-line border-l-[5px] border-l-brand bg-gradient-to-br from-sunken/80 to-surface p-2.5 shadow-sm sm:p-3">
      <legend className="px-1 text-sm font-bold text-brand">{title}</legend>
      {hint ? <p className="-mt-0.5 text-xs leading-snug text-ink-muted">{hint}</p> : null}
      <div className="grid w-full gap-x-2.5 gap-y-2 sm:grid-cols-2 sm:gap-x-3 xl:grid-cols-3 [&>*]:min-w-0 [&>*]:w-full">
        {children}
      </div>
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
  tableCtx,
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
  tableCtx?: ServiceTableContext;
}) {
  const ctx = useIntake();
  const t = useTranslations();
  const ti = useTranslations("intake");
  const issueText = useIssueText();
  if (ctx.config && !isVisible(ctx.config, k)) return null;
  const required = ctx.config ? isRequired(ctx.config, k, ctx.category) : false;
  const prefix = issuePrefix ?? k;
  const tableIssues = ctx.issues.filter((i) => i.field === k && i.severity === "error");
  const update = (i: number, name: string, v: unknown) =>
    onChange(rows.map((r, j) => (j === i ? ({ ...r, [name]: v } as R) : r)));
  return (
    <section className="flex flex-col gap-2" aria-labelledby={`${fid(k)}-title`} id={fid(k)}>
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
            <thead className="border-b-2 border-brand/20 bg-brand/[0.07] text-left text-ink">
              <tr>
                <th className="px-2 py-2.5 text-xs font-bold uppercase tracking-wide">#</th>
                {columns.map((c) => (
                  <th key={c.name} scope="col" className="px-2 py-2.5 text-xs font-bold uppercase tracking-wide">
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
                    const fieldKey = `${prefix}.${i}.${c.name}`;
                    const issue = ctx.issues.find(
                      (x) => x.field === fieldKey && x.severity === "error",
                    );
                    const v = r[c.name];
                    const colRequired = c.required ?? false;
                    const tableFormatKey = validateIntakeTableField(
                      fieldKey,
                      r as Record<string, unknown>,
                      colRequired,
                      tableCtx,
                    );
                    const hideIssue =
                      issue &&
                      intakeFieldLocallyValid(fieldKey, v, colRequired, r as Record<string, unknown>, tableCtx);
                    const activeIssue = hideIssue ? undefined : issue;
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
                          invalid={!!activeIssue || !!tableFormatKey}
                          onChange={(nv) => update(i, c.name, nv)}
                        />
                        {activeIssue ? (
                          <span className="block text-xs text-status-bad">{issueText(activeIssue)}</span>
                        ) : tableFormatKey ? (
                          <span className="block text-xs text-status-bad">
                            {ti.has(tableFormatKey) ? ti(tableFormatKey) : tableFormatKey}
                          </span>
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
  required?: boolean;
  fieldKey?: string;
  onChange: (v: unknown) => void;
}) {
  const t = useTranslations();
  const kind = col.kind ?? "text";
  const str = value === null || value === undefined ? "" : String(value);
  const cls = "h-9 text-sm";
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
    const options = (col.options ?? []).map((o) => ({
      value: o,
      label:
        col.optionText?.[o] ??
        (col.optionLabels && t.has(`${col.optionLabels}.${o}`)
          ? t(`${col.optionLabels}.${o}`)
          : o),
    }));
    return (
      <SelectMenu
        aria-label={label}
        aria-invalid={invalid || undefined}
        className={cls}
        size="sm"
        value={str}
        disabled={readOnly}
        placeholder={t("wf.f.choose")}
        options={options}
        onChange={(v) => onChange(v === "" ? null : v)}
      />
    );
  }
  if (kind === "date") {
    return (
      <DatePicker
        aria-label={label}
        aria-invalid={invalid || undefined}
        className={cls}
        value={str}
        disabled={readOnly}
        onChange={(iso) => onChange(iso)}
      />
    );
  }
  if (kind === "month") {
    return (
      <DatePicker
        mode="month"
        aria-label={label}
        aria-invalid={invalid || undefined}
        className={cls}
        value={str}
        disabled={readOnly}
        onChange={(iso) => onChange(iso)}
      />
    );
  }
  return (
    <Input
      aria-label={label}
      aria-invalid={invalid || undefined}
      className={cls}
      type="text"
      inputMode={kind === "number" ? "decimal" : undefined}
      readOnly={readOnly}
      value={str}
      onChange={(e) => {
        const raw = e.target.value;
        if (kind === "number") {
          if (raw === "") onChange(null);
          else {
            const n = Number(raw);
            if (!Number.isNaN(n)) onChange(n);
          }
        } else onChange(raw === "" ? null : raw);
      }}
    />
  );
}
