"use client";

/**
 * Record a pay commission (a new one, or the corporation's own tables for a state one). Saved as a
 * draft; the maker submits it and a second user approves. Levels are entered in the shape of the
 * structure: a scale ("5500-175-9000"), a pay band with grade pay, or matrix cells. Matrix cells can
 * be built from an entry pay, an increment rate and a rounding multiple.
 */
import {
  PAY_STRUCTURE_TYPES,
  type PayCommissionView,
  type PayLevelInput,
  type PayLevelsView,
  type PayStructureTypeCode,
} from "@pp/shared";
import { Button, Dialog, DialogContent, Field, Input, Select, Textarea } from "@pp/ui";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Notice, useAdmin, useErrorText } from "../admin-kit";

interface LevelRow {
  code: string;
  scale: string;
  band: string;
  bandMin: string;
  bandMax: string;
  gradePay: string;
  cells: string;
}

const emptyLevel = (): LevelRow => ({
  code: "",
  scale: "",
  band: "",
  bandMin: "",
  bandMax: "",
  gradePay: "",
  cells: "",
});

interface FormState {
  code: string;
  nameEn: string;
  nameMr: string;
  structureType: PayStructureTypeCode;
  effectiveFrom: string;
  effectiveTo: string;
  grRef: string;
  grDate: string;
  note: string;
  factor: string;
  roundUpTo: string;
  concordanceFrom: string;
  concordance: string;
  levels: LevelRow[];
}

const blank = (): FormState => ({
  code: "",
  nameEn: "",
  nameMr: "",
  structureType: "PAY_MATRIX",
  effectiveFrom: "",
  effectiveTo: "",
  grRef: "",
  grDate: "",
  note: "",
  factor: "",
  roundUpTo: "",
  concordanceFrom: "",
  concordance: "",
  levels: [emptyLevel()],
});

const num = (s: string) => (s.trim() === "" ? null : Number(s));

/** Cells raised by `rate` and rounded up to a multiple, like a pay matrix (kept in step with the engine). */
function buildCells(entry: number, count: number, rate: number, roundTo: number): number[] {
  const out = [entry];
  let cur = entry;
  for (let i = 1; i < count; i++) {
    // integer numerator and denominator (rate in percent, up to 2 decimals), then round up
    cur = Math.ceil((cur * (10000 + Math.round(rate * 100))) / (10000 * roundTo)) * roundTo;
    out.push(cur);
  }
  return out;
}

function fromInitial(entry: PayCommissionView, levels: PayLevelsView): FormState {
  return {
    code: entry.code,
    nameEn: entry.nameEn,
    nameMr: entry.nameMr ?? "",
    structureType: entry.structureType,
    effectiveFrom: entry.statewideFrom,
    effectiveTo: "",
    grRef: entry.source === "TENANT" ? (entry.gr?.grNo ?? "") : "",
    grDate: entry.source === "TENANT" ? (entry.gr?.grDate ?? "") : "",
    note: entry.source === "TENANT" ? (entry.note ?? "") : "",
    factor: levels.fitment ? String(levels.fitment.factor) : "",
    roundUpTo: levels.fitment?.round_up_to ? String(levels.fitment.round_up_to) : "",
    concordanceFrom: levels.concordanceFrom ?? "",
    concordance: levels.concordance.map((c) => `${c.from_level} = ${c.to_level}`).join("\n"),
    levels: levels.levels.map((l) => ({
      code: l.code,
      scale: l.scale ?? "",
      band: l.band ?? "",
      bandMin: l.band_min != null ? String(l.band_min) : "",
      bandMax: l.band_max != null ? String(l.band_max) : "",
      gradePay: l.grade_pay != null ? String(l.grade_pay) : "",
      cells: (l.cells ?? []).join(", "),
    })),
  };
}

export function PayCommissionDialog({
  open,
  onOpenChange,
  codes,
  mode = "create",
  recordId,
  initial,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  codes: string[];
  mode?: "create" | "edit" | "newVersion";
  recordId?: string;
  initial?: { entry: PayCommissionView; levels: PayLevelsView };
  onSaved: (text: string) => void;
}) {
  const t = useTranslations();
  const { call } = useAdmin();
  const errorText = useErrorText();
  const [f, setF] = useState<FormState>(blank);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [gen, setGen] = useState({ rate: "3", roundTo: "100", count: "40" });

  useEffect(() => {
    if (open) {
      setF(initial ? fromInitial(initial.entry, initial.levels) : blank());
      setError(null);
    }
  }, [open, initial]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((s) => ({ ...s, [k]: v }));
  const setLevel = (i: number, k: keyof LevelRow, v: string) =>
    setF((s) => ({ ...s, levels: s.levels.map((l, j) => (j === i ? { ...l, [k]: v } : l)) }));

  function level(l: LevelRow): PayLevelInput {
    const base = { code: l.code.trim() };
    switch (f.structureType) {
      case "SCALE":
        return { ...base, scale: l.scale.replace(/\s/g, "") };
      case "PAY_BAND_GP":
        return {
          ...base,
          band: l.band.trim() || null,
          band_min: num(l.bandMin),
          band_max: num(l.bandMax),
          grade_pay: num(l.gradePay),
        };
      case "PAY_MATRIX":
        return {
          ...base,
          cells: l.cells
            .split(/[\s,]+/)
            .filter(Boolean)
            .map(Number),
        };
    }
  }

  async function save() {
    setBusy(true);
    setError(null);
    const body = {
      code: f.code.trim().toUpperCase(),
      nameEn: f.nameEn,
      nameMr: f.nameMr,
      structureType: f.structureType,
      effectiveFrom: f.effectiveFrom,
      effectiveTo: f.effectiveTo || null,
      grRef: f.grRef,
      grDate: f.grDate || null,
      note: f.note,
      fitment: f.factor ? { factor: Number(f.factor), round_up_to: num(f.roundUpTo) } : null,
      concordanceFrom: f.concordanceFrom || null,
      concordance: f.concordance
        .split("\n")
        .map((line) => line.split("="))
        .filter((p) => p.length === 2 && p[0]!.trim() && p[1]!.trim())
        .map(([a, b]) => ({ from_level: a!.trim(), to_level: b!.trim() })),
      levels: f.levels.filter((l) => l.code.trim()).map(level),
      ...(mode === "edit" ? { version: initial?.entry.tenantRecord?.version } : {}),
    };
    const r =
      mode === "edit"
        ? await call(`/pay-commissions/records/${recordId}`, { method: "PUT", body })
        : mode === "newVersion"
          ? await call(`/pay-commissions/records/${recordId}/new-version`, {
              method: "POST",
              body,
            })
          : await call("/pay-commissions/records", { method: "POST", body });
    setBusy(false);
    if (r.ok) onSaved(t("admin.pay.saved"));
    else {
      const problems = (r.body as { details?: { problems?: string[] } } | null)?.details?.problems;
      setError([errorText(r.body), (problems ?? []).join("; ")].filter(Boolean).join(" "));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={t(
          mode === "edit"
            ? "admin.pay.editTitle"
            : mode === "newVersion"
              ? "admin.pay.newVersion"
              : "admin.pay.record",
        )}
        description={t("admin.pay.formIntro")}
        closeLabel={t("common.close")}
        className="max-h-[92vh] w-[min(96vw,56rem)] overflow-y-auto"
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={t("admin.pay.code")} hint={t("admin.pay.codeHint")} required>
              <Input
                value={f.code}
                list="pay-codes"
                disabled={mode === "newVersion"}
                onChange={(e) => set("code", e.target.value)}
              />
              <datalist id="pay-codes">
                {codes.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </Field>
            <Field label={t("admin.pay.structure")} required>
              <Select
                value={f.structureType}
                onChange={(e) => set("structureType", e.target.value as PayStructureTypeCode)}
              >
                {PAY_STRUCTURE_TYPES.map((s) => (
                  <option key={s} value={s}>
                    {t(`admin.pay.structures.${s}`)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("admin.pay.nameEn")} required>
              <Input value={f.nameEn} onChange={(e) => set("nameEn", e.target.value)} />
            </Field>
            <Field label={t("admin.pay.nameMr")}>
              <Input value={f.nameMr} onChange={(e) => set("nameMr", e.target.value)} />
            </Field>
            <Field label={t("admin.pay.effectiveFrom")} required>
              <Input
                type="date"
                value={f.effectiveFrom}
                onChange={(e) => set("effectiveFrom", e.target.value)}
              />
            </Field>
            <Field label={t("admin.pay.effectiveTo")}>
              <Input
                type="date"
                value={f.effectiveTo}
                onChange={(e) => set("effectiveTo", e.target.value)}
              />
            </Field>
            <Field label={t("admin.pay.grRef")}>
              <Input value={f.grRef} onChange={(e) => set("grRef", e.target.value)} />
            </Field>
            <Field label={t("admin.pay.grDate")}>
              <Input type="date" value={f.grDate} onChange={(e) => set("grDate", e.target.value)} />
            </Field>
            <Field label={t("admin.pay.fitmentFactor")} hint={t("admin.pay.fitmentHint")}>
              <Input
                inputMode="decimal"
                value={f.factor}
                onChange={(e) => set("factor", e.target.value)}
              />
            </Field>
            <Field label={t("admin.pay.roundUpToLabel")}>
              <Input
                inputMode="numeric"
                value={f.roundUpTo}
                onChange={(e) => set("roundUpTo", e.target.value)}
              />
            </Field>
            <Field label={t("admin.pay.concordanceFrom")}>
              <Select
                value={f.concordanceFrom}
                onChange={(e) => set("concordanceFrom", e.target.value)}
              >
                <option value="">—</option>
                {codes
                  .filter((c) => c !== f.code)
                  .map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
              </Select>
            </Field>
            <Field label={t("admin.pay.note")}>
              <Input value={f.note} onChange={(e) => set("note", e.target.value)} />
            </Field>
          </div>
          <Field label={t("admin.pay.concordanceRows")} hint={t("admin.pay.concordanceHint")}>
            <Textarea
              rows={4}
              value={f.concordance}
              onChange={(e) => set("concordance", e.target.value)}
              className="font-mono"
            />
          </Field>
          <fieldset className="flex flex-col gap-3 rounded-md border border-line p-3">
            <legend className="px-1 font-semibold">{t("admin.pay.levels")}</legend>
            {f.structureType === "PAY_MATRIX" ? (
              <div className="flex flex-wrap items-end gap-3 text-sm">
                <span className="text-ink-muted">{t("admin.pay.buildCells")}</span>
                <Field label={t("admin.pay.rate")} className="w-28">
                  <Input
                    inputMode="decimal"
                    value={gen.rate}
                    onChange={(e) => setGen({ ...gen, rate: e.target.value })}
                  />
                </Field>
                <Field label={t("admin.pay.roundTo")} className="w-28">
                  <Input
                    inputMode="numeric"
                    value={gen.roundTo}
                    onChange={(e) => setGen({ ...gen, roundTo: e.target.value })}
                  />
                </Field>
                <Field label={t("admin.pay.cellCount")} className="w-28">
                  <Input
                    inputMode="numeric"
                    value={gen.count}
                    onChange={(e) => setGen({ ...gen, count: e.target.value })}
                  />
                </Field>
              </div>
            ) : null}
            {f.levels.map((l, i) => (
              <div key={i} className="flex flex-wrap items-end gap-2 border-b border-line pb-3">
                <Field label={t("admin.pay.level")} className="w-36">
                  <Input value={l.code} onChange={(e) => setLevel(i, "code", e.target.value)} />
                </Field>
                {f.structureType === "SCALE" ? (
                  <Field label={t("admin.pay.scale")} className="min-w-64 grow">
                    <Input
                      value={l.scale}
                      placeholder="5500-175-9000"
                      onChange={(e) => setLevel(i, "scale", e.target.value)}
                    />
                  </Field>
                ) : null}
                {f.structureType === "PAY_BAND_GP" ? (
                  <>
                    <Field label={t("admin.pay.band")} className="w-24">
                      <Input value={l.band} onChange={(e) => setLevel(i, "band", e.target.value)} />
                    </Field>
                    <Field label={t("admin.pay.bandMin")} className="w-28">
                      <Input
                        inputMode="numeric"
                        value={l.bandMin}
                        onChange={(e) => setLevel(i, "bandMin", e.target.value)}
                      />
                    </Field>
                    <Field label={t("admin.pay.bandMax")} className="w-28">
                      <Input
                        inputMode="numeric"
                        value={l.bandMax}
                        onChange={(e) => setLevel(i, "bandMax", e.target.value)}
                      />
                    </Field>
                    <Field label={t("admin.pay.gradePay")} className="w-28">
                      <Input
                        inputMode="numeric"
                        value={l.gradePay}
                        onChange={(e) => setLevel(i, "gradePay", e.target.value)}
                      />
                    </Field>
                  </>
                ) : null}
                {f.structureType === "PAY_MATRIX" ? (
                  <>
                    <Field
                      label={t("admin.pay.cells")}
                      hint={t("admin.pay.cellsHint")}
                      className="min-w-64 grow"
                    >
                      <Input
                        value={l.cells}
                        onChange={(e) => setLevel(i, "cells", e.target.value)}
                      />
                    </Field>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const entry = Number(l.cells.split(/[\s,]+/)[0]);
                        if (!entry) return;
                        setLevel(
                          i,
                          "cells",
                          buildCells(
                            entry,
                            Number(gen.count) || 40,
                            Number(gen.rate) || 0,
                            Number(gen.roundTo) || 1,
                          ).join(", "),
                        );
                      }}
                    >
                      {t("admin.pay.build")}
                    </Button>
                  </>
                ) : null}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    set(
                      "levels",
                      f.levels.filter((_, j) => j !== i),
                    )
                  }
                >
                  {t("admin.grs.removeRow")}
                </Button>
              </div>
            ))}
            <div>
              <Button variant="outline" onClick={() => set("levels", [...f.levels, emptyLevel()])}>
                {t("admin.pay.addLevel")}
              </Button>
            </div>
          </fieldset>
          {error ? <Notice kind="error">{error}</Notice> : null}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              {t("admin.cancel")}
            </Button>
            <Button disabled={busy} onClick={() => void save()}>
              {t("admin.pay.saveDraft")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
