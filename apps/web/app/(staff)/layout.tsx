import { DraftWatermark } from "@pp/ui";
import { headers } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { StaffShell } from "../../components/staff-shell";
import { SAMPLE_CASES } from "../../lib/sample-cases";
import { getTenantShell } from "../../lib/tenant";

export default async function StaffLayout({ children }: { children: ReactNode }) {
  const tenant = await getTenantShell((await headers()).get("host"));
  const locale = await getLocale();
  const t = await getTranslations("common");
  const live = tenant.status === "LIVE";
  return (
    <>
      <StaffShell
        productName={locale === "mr" ? tenant.productNameMr : tenant.productNameEn}
        logoSrc={tenant.logoSrc}
        {...(live ? {} : { environmentLabel: t("draftSample") })}
        queueCount={SAMPLE_CASES.length}
      >
        {children}
      </StaffShell>
      {live ? null : <DraftWatermark label={t("draftSample")} />}
    </>
  );
}
