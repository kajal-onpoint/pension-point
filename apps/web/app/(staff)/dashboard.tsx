"use client";

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DateText,
  Money,
  PageHeader,
  StatCard,
  StatusChip,
} from "@pp/ui";
import { ArrowRight, Database } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { slaTone } from "../../components/workflow/workflow-view";
import { call, useApiErrorText, useResource } from "../../lib/use-api";
import { CASE_TONE, type CaseItem } from "./cases/case-list";
import type { RollMonthItem } from "./roll/roll-list";

/** Home: what is waiting with me, the case pipeline and this month's roll, from live data. */
export function Dashboard({ permissions }: { permissions: string[] }) {
  const t = useTranslations("home");
  const tw = useTranslations("wf");
  const tr = useTranslations("roll");
  const errorText = useApiErrorText();
  const has = (p: string) => permissions.includes(p);
  const queue = useResource<{ items: CaseItem[] }>(
    has("case.action.stage") ? "/cases?view=queue" : null,
  );
  const all = useResource<{ items: CaseItem[] }>(
    has("case.view.scope") || has("case.view.all") ? "/cases?view=all" : null,
  );
  const roll = useResource<{ items: RollMonthItem[]; activePensioners: number }>(
    has("roll.view") ? "/roll-months" : null,
  );
  const demo = useResource<{ demoCases: number; demoPensioners: number }>(
    has("config.import") ? "/demo" : null,
  );
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [demoMsg, setDemoMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const mine = queue.data?.items ?? [];
  const cases = all.data?.items ?? [];
  const overdue = mine.filter((c) => c.sla === "OVERDUE").length;
  const inProgress = cases.filter(
    (c) => !["PENSION_ACTIVE", "REJECTED", "WITHDRAWN"].includes(c.status),
  ).length;
  const month = roll.data?.items[0];

  const loadDemo = async () => {
    setLoadingDemo(true);
    setDemoMsg(null);
    const r = await call<{ cases: number; pensioners: number }>("/demo/load", { method: "POST" });
    setLoadingDemo(false);
    if (r.ok) {
      setDemoMsg({ ok: true, text: t("demoLoaded") });
      void demo.reload();
      void queue.reload();
      void all.reload();
      void roll.reload();
    } else setDemoMsg({ ok: false, text: errorText(r.body) });
  };

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-4 sm:p-6">
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        actions={
          has("case.action.stage") ? (
            <Button asChild>
              <Link href="/cases">
                {t("openQueue")}
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          ) : null
        }
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-3">
        {has("case.action.stage") ? (
          <StatCard
            label={t("waitingWithMe")}
            value={<span className="tabular">{queue.loading ? "…" : mine.length}</span>}
          />
        ) : null}
        {has("case.action.stage") ? (
          <StatCard
            label={t("overSla")}
            value={<span className="tabular">{queue.loading ? "…" : overdue}</span>}
            tone={overdue ? "bad" : "default"}
          />
        ) : null}
        {has("case.view.scope") || has("case.view.all") ? (
          <StatCard
            label={t("casesInProgress")}
            value={<span className="tabular">{all.loading ? "…" : inProgress}</span>}
          />
        ) : null}
        {has("roll.view") ? (
          <StatCard
            label={t("activePensioners")}
            value={<span className="tabular">{roll.data?.activePensioners ?? "…"}</span>}
          />
        ) : null}
        {has("roll.view") && month ? (
          <StatCard
            label={t("monthNet", { month: month.month })}
            value={<Money amount={month.net} paise={false} />}
            hint={tr(`status_.${month.status}`)}
          />
        ) : null}
      </div>

      {has("config.import") && demo.data && demo.data.demoCases === 0 ? (
        <Card>
          <CardHeader>
            <Database aria-hidden className="size-5 text-brand" />
            <CardTitle>{t("demoTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="max-w-3xl text-ink-muted">{t("demoIntro")}</p>
            <div>
              <Button loading={loadingDemo} onClick={loadDemo}>
                {t("demoLoad")}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
      {has("config.import") && demo.data && demo.data.demoCases > 0 ? (
        <p className="text-sm text-ink-muted">
          {t("demoPresent", { cases: demo.data.demoCases, pensioners: demo.data.demoPensioners })}
        </p>
      ) : null}
      {has("config.view") ? (
        <Card>
          <CardHeader>
            <CardTitle>{t("setupTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href="/admin/workflows">{t("setupWorkflows")}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/admin/organisation">{t("setupOrganisation")}</Link>
            </Button>
            {has("users.view") ? (
              <Button asChild variant="outline">
                <Link href="/admin/users">{t("setupUsers")}</Link>
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <Link href="/admin">{t("setupAll")}</Link>
            </Button>
          </CardContent>
        </Card>
      ) : null}
      {demoMsg ? (
        <p
          role={demoMsg.ok ? "status" : "alert"}
          className={demoMsg.ok ? "text-status-ok" : "text-status-bad"}
        >
          {demoMsg.text}
        </p>
      ) : null}

      {has("case.action.stage") ? (
        <Card>
          <CardHeader>
            <CardTitle>{t("waitingTitle")}</CardTitle>
          </CardHeader>
          <CardContent>
            {mine.length === 0 ? (
              <p className="text-ink-muted">{queue.loading ? tw("loading") : tw("queueEmpty")}</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {mine.slice(0, 6).map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/cases/${c.id}`}
                      className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 py-2 hover:bg-sunken"
                    >
                      <span className="tabular text-sm text-ink-muted">{c.caseNo}</span>
                      <span className="font-semibold">{c.employeeName}</span>
                      <StatusChip tone={CASE_TONE[c.status] ?? "draft"}>
                        {tw(`caseStatus.${c.status}`)}
                      </StatusChip>
                      {c.stageName ? (
                        <span className="text-sm text-ink-muted">{c.stageName}</span>
                      ) : null}
                      {c.slaDueAt ? (
                        <span className="ml-auto">
                          <StatusChip tone={slaTone(c.sla)}>
                            {tw("due")} <DateText value={c.slaDueAt} />
                          </StatusChip>
                        </span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      ) : null}

      {has("roll.view") && month ? (
        <Card>
          <CardHeader>
            <CardTitle>{t("rollTitle", { month: month.month })}</CardTitle>
            <StatusChip tone="in-progress">
              {month.stageName ?? tr(`status_.${month.status}`)}
            </StatusChip>
            <Button asChild variant="outline" className="ml-auto">
              <Link href={`/roll/${month.id}`}>{t("openRoll")}</Link>
            </Button>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-sm text-ink-muted">{tr("pensioners")}</p>
              <p className="tabular text-xl font-semibold">{month.pensionerCount}</p>
            </div>
            <div>
              <p className="text-sm text-ink-muted">{tr("gross")}</p>
              <p className="text-xl font-semibold">
                <Money amount={month.gross} />
              </p>
            </div>
            <div>
              <p className="text-sm text-ink-muted">{tr("net")}</p>
              <p className="text-xl font-semibold">
                <Money amount={month.net} />
              </p>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
