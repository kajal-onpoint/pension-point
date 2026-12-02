import { PageHeader, StatusChip } from "@pp/ui";
import { FileText } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { IntakeGuideInfo } from "../intake/intake-guide-info";
import { IntakeWizard } from "../intake/intake-wizard";

export default async function NewCasePage() {
  const t = await getTranslations("wf");
  const tc = await getTranslations("common");
  const ti = await getTranslations("intake");
  return (
    <div className="flex flex-col gap-3 p-3 sm:gap-4 sm:p-4 lg:p-5">
      <PageHeader
        eyebrow={t("casesEyebrow")}
        title={t("newCaseTitle")}
        meta={<StatusChip tone="draft">{tc("draftSample")}</StatusChip>}
      />

      <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-md">
        <div
          className="flex items-center gap-2 border-b border-line bg-brand/[0.04] px-3 py-2 sm:px-4"
          role="note"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-brand text-white">
            <FileText className="size-4" aria-hidden />
          </span>
          <span className="min-w-0 flex-1 text-xs font-bold uppercase tracking-wide text-brand sm:text-sm">
            {ti("formNoticeTitle")}
          </span>
          <IntakeGuideInfo />
        </div>
        <div className="bg-gradient-to-b from-brand/[0.02] to-surface p-2 sm:p-3">
          <IntakeWizard />
        </div>
      </div>
    </div>
  );
}