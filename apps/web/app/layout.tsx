import "@fontsource-variable/noto-sans";
import "@fontsource-variable/noto-sans-devanagari";
import "./globals.css";

import { brandingToCssVars } from "@pp/ui";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import type { CSSProperties, ReactNode } from "react";
import { Providers } from "../components/providers";
import { getTenantShell } from "../lib/tenant";

export async function generateMetadata(): Promise<Metadata> {
  const tenant = await getTenantShell((await headers()).get("host"));
  const locale = await getLocale();
  return {
    title: locale === "mr" ? tenant.productNameMr : tenant.productNameEn,
    ...(tenant.logoSrc ? { icons: { icon: tenant.logoSrc } } : {}),
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const tenant = await getTenantShell((await headers()).get("host"));
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      data-tenant={tenant.code}
      style={brandingToCssVars(tenant.branding) as CSSProperties}
    >
      <body>
        <NextIntlClientProvider>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
