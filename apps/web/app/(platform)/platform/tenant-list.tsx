"use client";

import type { PlatformTenantSummary } from "@pp/shared";
import { Button, DataTable, DateText, PageHeader, Skeleton, StatCard, StatusChip } from "@pp/ui";
import type { ColumnDef } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { platformApi, toPlatformLogin } from "../../../lib/platform-api";
import { TENANT_STATUS_TONE } from "../../../lib/platform-status";

/** PP-1-1: every tenant on the platform, with lifecycle counts. */
export function TenantList() {
  const t = useTranslations("platformConsole");
  const locale = useLocale();
  const router = useRouter();
  const [rows, setRows] = useState<PlatformTenantSummary[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    void platformApi<PlatformTenantSummary[]>("/tenants").then((r) => {
      if (r.status === 401) return toPlatformLogin();
      if (r.ok) setRows(r.body);
      else setFailed(true);
    });
  }, []);

  const columns = useMemo<ColumnDef<PlatformTenantSummary, unknown>[]>(
    () => [
      {
        accessorKey: "code",
        header: t("list.code"),
        cell: (c) => <span className="tabular font-semibold">{c.getValue<string>()}</span>,
      },
      {
        id: "name",
        header: t("list.name"),
        accessorFn: (r) => (locale === "mr" ? r.nameMr : r.nameEn),
        enableHiding: false,
      },
      {
        accessorKey: "type",
        header: t("list.type"),
        cell: (c) => t(`bodyType.${c.getValue<string>()}` as "bodyType.OTHER"),
        meta: { hideBelow: "lg" },
      },
      { accessorKey: "district", header: t("list.district"), meta: { hideBelow: "md" } },
      {
        accessorKey: "status",
        header: t("list.status"),
        cell: (c) => {
          const s = c.row.original.status;
          return <StatusChip tone={TENANT_STATUS_TONE[s]}>{t(`status.${s}`)}</StatusChip>;
        },
      },
      {
        accessorKey: "goLiveDate",
        header: t("list.goLive"),
        cell: (c) => {
          const v = c.getValue<string | null>();
          return v ? <DateText value={v} /> : <span className="text-ink-muted">–</span>;
        },
        meta: { hideBelow: "md" },
      },
    ],
    [t, locale],
  );

  const count = (s: PlatformTenantSummary["status"]) =>
    rows?.filter((r) => r.status === s).length ?? 0;

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6">
      <PageHeader
        eyebrow={t("list.eyebrow")}
        title={t("list.title")}
        actions={
          <Button asChild>
            <Link href="/platform/tenants/new">
              <Plus aria-hidden />
              {t("nav.newCorporation")}
            </Link>
          </Button>
        }
      />
      <p className="max-w-3xl text-ink-muted">{t("list.intro")}</p>
      {failed ? (
        <p role="alert" className="rounded-md border border-status-bad p-3 text-status-bad">
          {t("list.loadFailed")}
        </p>
      ) : rows === null ? (
        <div aria-busy className="flex flex-col gap-3">
          <span className="sr-only">{t("loading")}</span>
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label={t("list.total")} value={rows.length} />
            <StatCard label={t("list.live")} value={count("LIVE")} tone="ok" />
            <StatCard label={t("list.uat")} value={count("UAT")} />
            <StatCard label={t("list.setup")} value={count("SETUP")} />
          </div>
          <DataTable
            columns={columns}
            data={rows}
            getRowId={(r) => r.id}
            onRowActivate={(r) => router.push(`/platform/tenants/${r.id}`)}
            labels={{
              caption: t("list.caption"),
              empty: t("list.empty"),
              columns: t("list.columns"),
              sortAscending: t("list.sortAsc"),
              sortDescending: t("list.sortDesc"),
            }}
          />
        </>
      )}
    </div>
  );
}
