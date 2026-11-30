import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Money,
  PageHeader,
  StageTracker,
  StatCard,
  StatusChip,
} from "@pp/ui";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { SAMPLE_CASES, SAMPLE_STAGES } from "../../lib/sample-cases";

export default async function DashboardPage() {
  const t = await getTranslations();
  const recent = SAMPLE_CASES[0]!;
  const overdue = SAMPLE_CASES.filter((c) => c.status.tone === "overdue").length;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-4 sm:p-6">
      <PageHeader
        eyebrow={t("dashboard.eyebrow")}
        title={t("dashboard.title")}
        actions={
          <Button asChild>
            <Link href="/cases">
              {t("dashboard.openQueue")}
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        }
      />
      <p className="text-sm text-ink-muted">{t("common.sampleData")}</p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-3">
        <StatCard label={t("dashboard.waitingWithMe")} value={SAMPLE_CASES.length} />
        <StatCard label={t("dashboard.overSla")} value={overdue} tone="bad" />
        <StatCard
          label={t("dashboard.gratuityPipeline")}
          value={<Money amount="10887600" paise={false} />}
        />
        <StatCard
          label={t("dashboard.pensionersActive")}
          value="9,214"
          hint={t("dashboard.sinceLastMonth", { delta: "+37" })}
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{t("dashboard.recentCase")}</CardTitle>
          <span className="tabular text-ink-muted">{recent.caseNo}</span>
          <StatusChip tone={recent.status.tone}>
            {t("status.withStage", { stage: t(`stages.${recent.status.stage ?? "hod"}`) })}
          </StatusChip>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <p className="font-semibold">{recent.employee}</p>
          <StageTracker
            label={t("stages.label")}
            stages={SAMPLE_STAGES.map((s, i) => ({
              key: s,
              label: t(`stages.${s}`),
              state:
                i < recent.stageIndex ? "done" : i === recent.stageIndex ? "current" : "upcoming",
              ...(i === recent.stageIndex
                ? { meta: t("stages.days", { count: recent.daysInStage }) }
                : {}),
            }))}
          />
        </CardContent>
      </Card>
    </div>
  );
}
