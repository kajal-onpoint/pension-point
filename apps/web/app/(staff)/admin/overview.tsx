"use client";

import type {
  DepartmentView,
  DesignationView,
  NumberSeriesView,
  OfficeView,
  SignatoryView,
  TenantProfileView,
  UserView,
} from "@pp/shared";
import { Card, CardContent, PageHeader, StatusChip } from "@pp/ui";
import { CheckCircle2, Circle } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useAdmin, useBilingual, useResource } from "./admin-kit";

/** Admin home: what is configured and what is left before go-live (docs/03 §8 order). */
export function AdminOverview() {
  const t = useTranslations();
  const { can } = useAdmin();
  const name = useBilingual();
  const profile = useResource<TenantProfileView>("/config/profile");
  const depts = useResource<DepartmentView[]>("/config/departments");
  const offices = useResource<OfficeView[]>("/config/offices");
  const desigs = useResource<DesignationView[]>("/config/designations");
  const signs = useResource<SignatoryView[]>("/config/signatories");
  const series = useResource<NumberSeriesView[]>("/config/number-series");
  const users = useResource<UserView[]>(can("users.view") ? "/users" : "/config/departments");

  const p = profile.data;
  const placeholder = (v: string | null | undefined) => !v || v.includes("[");
  const userCount = can("users.view") ? ((users.data as UserView[] | null) ?? []).length : null;
  const pending = (series.data ?? []).filter((s) => s.pending).length;

  const steps = [
    {
      key: "profile",
      href: "/admin/profile",
      done: Boolean(p && !placeholder(p.details.addressEn) && !placeholder(p.details.ddoCode)),
    },
    {
      key: "signatories",
      href: "/admin/profile?tab=signatories",
      done: (signs.data ?? []).length > 0,
    },
    { key: "departments", href: "/admin/organisation", done: (depts.data ?? []).length > 0 },
    {
      key: "designations",
      href: "/admin/organisation?tab=designations",
      done: (desigs.data ?? []).some((d) => d.isApprover),
    },
    { key: "users", href: "/admin/users", done: (userCount ?? 0) > 1 },
    {
      key: "numberSeries",
      href: "/admin/number-series",
      done: (series.data ?? []).length >= 5 && pending === 0,
    },
  ];

  const stats = [
    {
      key: "departments",
      value: (depts.data ?? []).filter((d) => d.active).length,
      href: "/admin/organisation",
    },
    {
      key: "offices",
      value: (offices.data ?? []).filter((d) => d.active).length,
      href: "/admin/organisation?tab=offices",
    },
    {
      key: "designations",
      value: (desigs.data ?? []).filter((d) => d.active).length,
      href: "/admin/organisation?tab=designations",
    },
    ...(userCount === null ? [] : [{ key: "users", value: userCount, href: "/admin/users" }]),
    { key: "pendingApprovals", value: pending, href: "/admin/number-series" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={t("admin.eyebrow")}
        title={p ? name(p.nameEn, p.nameMr) : t("admin.title")}
        meta={
          p ? (
            <StatusChip tone="in-progress">{t(`admin.tenantStatus.${p.status}`)}</StatusChip>
          ) : null
        }
      />
      <p className="max-w-3xl text-ink-muted">{t("admin.overviewIntro")}</p>

      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {stats.map((s) => (
          <li key={s.key}>
            <Link href={s.href} className="block rounded-lg focus-visible:outline-2">
              <Card className="h-full transition-colors hover:border-brand">
                <CardContent className="flex flex-col gap-1 p-4">
                  <span className="text-sm text-ink-muted">{t(`admin.stats.${s.key}`)}</span>
                  <span className="tabular text-3xl font-semibold">{s.value}</span>
                </CardContent>
              </Card>
            </Link>
          </li>
        ))}
      </ul>

      <section aria-labelledby="setup-h" className="max-w-3xl">
        <h2 id="setup-h" className="mb-2 text-lg font-semibold">
          {t("admin.setupTitle")}
        </h2>
        <ol className="flex flex-col divide-y divide-line rounded-lg border border-line bg-surface">
          {steps.map((s, i) => (
            <li key={s.key}>
              <Link
                href={s.href}
                className="flex min-h-11 items-center gap-3 px-4 py-3 hover:bg-sunken"
              >
                {s.done ? (
                  <CheckCircle2 aria-hidden className="size-5 text-status-ok" />
                ) : (
                  <Circle aria-hidden className="size-5 text-ink-muted" />
                )}
                <span className="flex-1">
                  {i + 1}. {t(`admin.setup.${s.key}`)}
                </span>
                <StatusChip tone={s.done ? "approved" : "draft"}>
                  {s.done ? t("admin.done") : t("admin.toDo")}
                </StatusChip>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
