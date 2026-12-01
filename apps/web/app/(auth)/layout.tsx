import { DraftWatermark } from "@pp/ui";
import { headers } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { LanguageToggle } from "../../components/language-toggle";
import { getTenantShell } from "../../lib/tenant";

/** Sign-in pages: tenant branding without the staff navigation. */
export default async function AuthLayout({ children }: { children: ReactNode }) {
  const tenant = await getTenantShell((await headers()).get("host"));
  const locale = await getLocale();
  const t = await getTranslations("common");
  const live = tenant.status === "LIVE";
  const productName = locale === "mr" ? tenant.productNameMr : tenant.productNameEn;
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="flex items-center justify-between gap-4 bg-brand px-4 py-3 text-on-brand sm:px-6">
        <div className="flex items-center gap-3">
          {tenant.logoSrc ? (
            <img
              src={tenant.logoSrc}
              alt=""
              width={40}
              height={40}
              className="size-10 rounded bg-white p-0.5"
            />
          ) : null}
          <span className="text-lg font-semibold">{productName}</span>
          {live ? null : (
            <span
              role="status"
              className="rounded bg-accent px-2 py-0.5 text-sm font-semibold text-ink"
            >
              {t("draftSample")}
            </span>
          )}
        </div>
        <LanguageToggle />
      </header>
      <main className="flex flex-1 items-start justify-center px-4 py-10 sm:py-16">
        <div className="w-full max-w-md rounded-lg border border-line bg-surface p-6 shadow-sm sm:p-8">
          {children}
        </div>
      </main>
      {live ? null : <DraftWatermark label={t("draftSample")} />}
    </div>
  );
}
