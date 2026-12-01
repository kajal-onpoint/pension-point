import { brandingToCssVars, DEFAULT_BRANDING } from "@pp/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { CSSProperties, ReactNode } from "react";
import { PlatformShell } from "../../../components/platform-shell";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("platformConsole");
  return { title: t("productName") };
}

/**
 * onPoint platform console (story 0.8). Neutral platform branding, never a tenant's: the
 * console runs outside any tenant, whatever host it is opened on.
 */
export default function PlatformLayout({ children }: { children: ReactNode }) {
  return (
    <div
      data-surface="platform"
      className="min-h-dvh bg-canvas text-ink"
      style={brandingToCssVars(DEFAULT_BRANDING) as CSSProperties}
    >
      <PlatformShell>{children}</PlatformShell>
    </div>
  );
}
