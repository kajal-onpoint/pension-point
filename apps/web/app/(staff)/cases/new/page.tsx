import { PageHeader } from "@pp/ui";
import { getTranslations } from "next-intl/server";
import { IntakeWizard } from "../intake/intake-wizard";

export default async function NewCasePage() {
  const t = await getTranslations("wf");
  const ti = await getTranslations("intake");
  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      <PageHeader eyebrow={t("casesEyebrow")} title={t("newCaseTitle")} />
      <p className="max-w-3xl text-ink-muted">{ti("newIntro")}</p>
      <IntakeWizard />
    </div>
  );
}
