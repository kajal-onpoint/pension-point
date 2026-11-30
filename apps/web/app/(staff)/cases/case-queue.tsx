"use client";

import {
  amountInWords,
  compareDecimal,
  Button,
  DataTable,
  DateText,
  Field,
  Money,
  StageTracker,
  StatusChip,
  Textarea,
  type StageState,
} from "@pp/ui";
import type { ColumnDef } from "@tanstack/react-table";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { SAMPLE_STAGES, SAMPLE_STEP, type SampleCase } from "../../../lib/sample-cases";

/** Queue table + "Your action" panel (docs/11 §2). Preview only: nothing is saved. */
export function CaseQueue({ cases }: { cases: SampleCase[] }) {
  const t = useTranslations();
  const reduce = useReducedMotion();
  const [selectedId, setSelectedId] = useState<string | null>(cases[0]?.id ?? null);
  const selected = cases.find((c) => c.id === selectedId) ?? null;

  const statusLabel = (c: SampleCase) =>
    c.status.key === "withStage"
      ? t("status.withStage", { stage: t(`stages.${c.status.stage ?? "hod"}`) })
      : t(`status.${c.status.key}`);

  const columns = useMemo<ColumnDef<SampleCase, unknown>[]>(
    () => [
      {
        accessorKey: "caseNo",
        header: t("cases.caseNo"),
        cell: (c) => <span className="tabular">{c.getValue<string>()}</span>,
      },
      { accessorKey: "employee", header: t("cases.employee"), enableHiding: false },
      {
        accessorKey: "category",
        header: t("cases.category"),
        cell: (c) => t(`cases.${c.row.original.category}`),
        meta: { hideBelow: "2xl" },
      },
      {
        id: "status",
        header: t("cases.status"),
        accessorFn: (r) => r.status.key,
        cell: (c) => (
          <StatusChip tone={c.row.original.status.tone}>{statusLabel(c.row.original)}</StatusChip>
        ),
      },
      {
        accessorKey: "retirementDate",
        header: t("cases.retirement"),
        cell: (c) => <DateText value={c.getValue<string>()} />,
        meta: { hideBelow: "md" },
      },
      {
        accessorKey: "pension",
        header: t("cases.pension"),
        cell: (c) => <Money amount={c.getValue<string>()} />,
        sortingFn: (a, b) => compareDecimal(a.original.pension, b.original.pension),
        meta: { align: "right" },
      },
    ],
    // statusLabel only depends on t, which changes with the locale.
    [t],
  );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <DataTable
        columns={columns}
        data={cases}
        getRowId={(r) => r.id}
        selectedRowId={selectedId}
        onRowActivate={(r) => setSelectedId(r.id)}
        labels={{
          caption: t("cases.title"),
          empty: t("cases.empty"),
          columns: t("cases.columns"),
          sortAscending: t("cases.sortAsc"),
          sortDescending: t("cases.sortDesc"),
        }}
      />
      <AnimatePresence mode="wait" initial={false}>
        {selected ? (
          <motion.div
            key={selected.id}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
          >
            <ActionPanel key={selected.id} c={selected} statusLabel={statusLabel(selected)} />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function ActionPanel({ c, statusLabel }: { c: SampleCase; statusLabel: string }) {
  const t = useTranslations();
  const [remark, setRemark] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const stageState = (i: number): StageState => {
    if (c.status.key === "returned" && i === 0) return "returned";
    return i < c.stageIndex ? "done" : i === c.stageIndex ? "current" : "upcoming";
  };

  return (
    <section
      aria-labelledby="action-title"
      className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-4 xl:sticky xl:top-20"
    >
      <div className="flex flex-col gap-1">
        <h2 id="action-title" className="text-lg font-semibold">
          {t("cases.yourAction")} · <span className="tabular">{c.caseNo}</span>
        </h2>
        <p className="text-sm text-ink-muted">
          {c.employee} · {t("cases.inStage", { days: t("stages.days", { count: c.daysInStage }) })}
        </p>
        <div>
          <StatusChip tone={c.status.tone}>{statusLabel}</StatusChip>
        </div>
      </div>
      <StageTracker
        orientation="vertical"
        label={t("stages.label")}
        stages={SAMPLE_STAGES.map((s, i) => ({
          key: s,
          label: t(`stages.${s}`),
          state: stageState(i),
        }))}
      />
      <details className="group rounded-md border border-dashed border-line-strong px-3 py-2">
        <summary className="flex min-h-9 cursor-pointer items-center font-semibold">
          {t("cases.howCalculated")}
        </summary>
        <dl className="mt-2 grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 text-sm">
          <dt>{t("cases.avgEmoluments")}</dt>
          <dd className="text-right">
            <Money amount={c.avgEmoluments} />
          </dd>
          <dt>
            {t("cases.basicPension")}
            <span className="block text-ink-muted">
              {t("cases.basicFormula", { formula: SAMPLE_STEP.formula, rev: SAMPLE_STEP.revision })}
            </span>
          </dt>
          <dd className="text-right">
            <Money amount={c.pension} />
          </dd>
        </dl>
        <p className="mt-2 text-sm text-ink-muted">{amountInWords(c.pension)}</p>
      </details>
      <form className="flex flex-col gap-3" onSubmit={(e) => e.preventDefault()} noValidate>
        <Field label={t("cases.remark")} hint={t("cases.remarkHint")} error={error ?? undefined}>
          <Textarea value={remark} onChange={(e) => setRemark(e.target.value)} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            onClick={() => {
              setError(null);
              setNotice(t("cases.forwarded"));
            }}
          >
            {t("cases.forward")}
          </Button>
          <Button
            type="button"
            variant="caution"
            onClick={() => {
              // Mirrors the API rule: returns need a written reason (CLAUDE.md §2.7).
              setNotice(null);
              setError(remark.trim() ? null : t("cases.remarkRequired"));
            }}
          >
            {t("cases.return")}
          </Button>
        </div>
        <p role="status" className="min-h-6 text-sm text-status-ok">
          {notice}
        </p>
      </form>
    </section>
  );
}
