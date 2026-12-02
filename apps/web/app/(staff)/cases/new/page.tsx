import { PageHeader, StatusChip } from "@pp/ui";
import { CheckCircle2, FileText, Shield } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { IntakeWizard } from "../intake/intake-wizard";

export default async function NewCasePage() {
  const t = await getTranslations("wf");
  const tc = await getTranslations("common");
  const ti = await getTranslations("intake");
  const tips = ["tip1", "tip2", "tip3"] as const;
  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow={t("casesEyebrow")}
        title={t("newCaseTitle")}
        meta={<StatusChip tone="draft">{tc("draftSample")}</StatusChip>}
      />

      <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-md">
        <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <div className="flex flex-wrap items-start gap-3 border-b border-line bg-gradient-to-br from-brand/[0.09] to-surface px-4 py-4 sm:px-6 lg:border-b-0 lg:border-r">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-brand text-white shadow-sm">
              <FileText className="size-6" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-wider text-brand">{ti("formNoticeTitle")}</p>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">{ti("newIntro")}</p>
            </div>
          </div>
          <aside className="border-b border-line bg-sunken/40 px-4 py-4 sm:px-5 lg:border-b-0">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-ink">
              <Shield className="size-3.5 text-brand" aria-hidden />
              {ti("guideTitle")}
            </p>
            <ul className="mt-3 flex flex-col gap-2">
              {tips.map((key) => (
                <li key={key} className="flex gap-2 text-xs leading-snug text-ink-muted">
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-status-good" aria-hidden />
                  {ti(`guide.${key}`)}
                </li>
              ))}
            </ul>
          </aside>
        </div>
        <div className="bg-gradient-to-b from-brand/[0.03] to-surface p-4 sm:p-6">
          <IntakeWizard />
        </div>
      </div>
    </div>
  );
}
