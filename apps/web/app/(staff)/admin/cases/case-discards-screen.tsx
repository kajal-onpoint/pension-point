"use client";

import type { DiscardableCaseView } from "@pp/shared";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DataTable,
  PageHeader,
  StatusChip,
} from "@pp/ui";
import type { ColumnDef } from "@tanstack/react-table";
import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { CASE_TONE } from "../../cases/case-list";
import { Notice, ReasonDialog, useAdmin, useErrorText, useResource, useTableLabels } from "../admin-kit";

interface DiscardablePage {
  items: DiscardableCaseView[];
}

export function CaseDiscardsScreen() {
  const t = useTranslations();
  const { can, call } = useAdmin();
  const allowed = can("case.discard");
  const list = useResource<DiscardablePage>(allowed ? "/cases/discardable" : "/config/profile");
  const labels = useTableLabels(t("admin.cases.title"));
  const errorText = useErrorText();
  const [target, setTarget] = useState<DiscardableCaseView | null>(null);

  const columns = useMemo<ColumnDef<DiscardableCaseView, unknown>[]>(
    () => [
      {
        accessorKey: "caseNo",
        header: t("cases.caseNo"),
        cell: (c) => <span className="font-mono text-sm">{c.getValue<string>()}</span>,
      },
      { accessorKey: "employeeName", header: t("cases.employee") },
      {
        accessorKey: "category",
        header: t("cases.category"),
        cell: (c) => t(`cases.category.${c.getValue<string>()}`),
      },
      { accessorKey: "departmentName", header: t("admin.cases.department"), meta: { hideBelow: "md" } },
      {
        accessorKey: "status",
        header: t("cases.status"),
        cell: (c) => (
          <StatusChip tone={CASE_TONE[c.getValue<string>()] ?? "draft"}>
            {t(`cases.caseStatus.${c.getValue<string>()}`)}
          </StatusChip>
        ),
      },
      {
        id: "actions",
        header: t("admin.actions"),
        cell: ({ row }) => (
          <Button type="button" variant="danger" size="sm" onClick={() => setTarget(row.original)}>
            <Trash2 className="size-4" aria-hidden />
            {t("admin.cases.discard")}
          </Button>
        ),
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [t],
  );

  if (!allowed) {
    return (
      <div>
        <PageHeader title={t("admin.cases.title")} eyebrow={t("admin.eyebrow")} />
        <p className="text-ink-muted">{t("admin.noAccess")}</p>
      </div>
    );
  }

  const rows = list.data?.items ?? [];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={t("admin.cases.title")} eyebrow={t("admin.eyebrow")} />
      <p className="max-w-3xl text-sm text-ink-muted">{t("admin.cases.intro")}</p>
      {list.error ? (
        <Notice kind="error">{errorText(list.error)}</Notice>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>{t("admin.cases.listTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={rows}
            getRowId={(r) => r.id}
            labels={{
              ...labels,
              empty: list.loading ? t("admin.cases.loading") : t("admin.cases.empty"),
            }}
          />
        </CardContent>
      </Card>
      <ReasonDialog
        open={target !== null}
        onOpenChange={(o) => !o && setTarget(null)}
        title={t("admin.cases.confirmTitle")}
        description={
          target
            ? t("admin.cases.confirmBody", {
                caseNo: target.caseNo,
                name: target.employeeName,
              })
            : undefined
        }
        confirmLabel={t("admin.cases.discard")}
        danger
        onConfirm={async (reason) => {
          const r = await call(`/cases/${target!.id}/discard`, {
            method: "POST",
            body: { reason },
          });
          if (r.ok) void list.reload();
          return r;
        }}
      />
    </div>
  );
}