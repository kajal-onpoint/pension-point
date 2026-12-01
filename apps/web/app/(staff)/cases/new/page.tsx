import { PageHeader } from "@pp/ui";
import { getTranslations } from "next-intl/server";
import { CaseForm } from "../case-form";

export default async function NewCasePage() {
  const t = await getTranslations("wf");
  return (
    <div className="flex max-w-4xl flex-col gap-6 p-4 sm:p-6">
      <PageHeader eyebrow={t("casesEyebrow")} title={t("newCaseTitle")} />
      <p className="text-ink-muted">{t("newCaseIntro")}</p>
      <CaseForm />
    </div>
  );
}
