import { PageHeader, StatusChip } from "@pp/ui";
import { getTranslations } from "next-intl/server";
import { SAMPLE_CASES } from "../../../lib/sample-cases";
import { CaseQueue } from "./case-queue";

export default async function MyQueuePage() {
  const t = await getTranslations();
  return (
    <div className="flex flex-col gap-4 p-4 sm:p-6">
      <PageHeader
        eyebrow={t("cases.eyebrow")}
        title={t("cases.title")}
        meta={
          <StatusChip tone="in-progress">
            {t("cases.needAction", { count: SAMPLE_CASES.length })}
          </StatusChip>
        }
      />
      <p className="text-sm text-ink-muted">{t("common.sampleData")}</p>
      <CaseQueue cases={SAMPLE_CASES} />
    </div>
  );
}
