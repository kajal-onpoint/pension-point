"use client";

import type { GovernmentResolutionView } from "@pp/shared";
import { DataTable, DateText, PageHeader } from "@pp/ui";
import type { ColumnDef } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { useBilingual, useResource, useTableLabels } from "../admin-kit";

/** Read-only GR register (story 1.7 part): the GRs the Maharashtra baseline cites. */
export function GrRegister() {
  const t = useTranslations();
  const name = useBilingual();
  const list = useResource<GovernmentResolutionView[]>("/config/government-resolutions");
  const labels = useTableLabels(t("admin.grs.title"));
  const columns = useMemo<ColumnDef<GovernmentResolutionView, unknown>[]>(
    () => [
      {
        accessorKey: "grNo",
        header: t("admin.grs.grNo"),
        cell: (c) => <span className="font-mono text-sm">{c.getValue<string>()}</span>,
      },
      {
        accessorKey: "grDate",
        header: t("admin.grs.grDate"),
        cell: (c) => <DateText value={c.getValue<string>()} />,
      },
      {
        id: "subject",
        header: t("admin.grs.subject"),
        accessorFn: (g) => name(g.subjectEn, g.subjectMr),
        enableHiding: false,
      },
      {
        accessorKey: "issuingDepartment",
        header: t("admin.grs.department"),
        cell: (c) => c.getValue<string | null>() ?? "—",
        meta: { hideBelow: "lg" },
      },
      {
        accessorKey: "statewideEffectiveFrom",
        header: t("admin.grs.effective"),
        cell: (c) => {
          const v = c.getValue<string | null>();
          return v ? <DateText value={v} /> : "—";
        },
        meta: { hideBelow: "md" },
      },
      {
        id: "rules",
        header: t("admin.grs.rules"),
        accessorFn: (g) => g.ruleKeys.join(", ") || "—",
        meta: { hideBelow: "xl" },
      },
    ],
    [t, name],
  );
  return (
    <div className="flex flex-col gap-4">
      <PageHeader eyebrow={t("admin.eyebrow")} title={t("admin.grs.title")} />
      <p className="max-w-3xl text-ink-muted">{t("admin.grs.intro")}</p>
      <DataTable columns={columns} data={list.data ?? []} getRowId={(g) => g.id} labels={labels} />
    </div>
  );
}
