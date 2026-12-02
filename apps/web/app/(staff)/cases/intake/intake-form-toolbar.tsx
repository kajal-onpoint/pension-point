"use client";

import { StatusChip, cn } from "@pp/ui";
import { Cloud, CloudOff, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

export function IntakeFormToolbar({
  caseId,
  caseNo,
  dirty,
  savedAt,
  busy,
}: {
  caseId: string | null;
  caseNo?: string | null;
  dirty: boolean;
  savedAt: string | null;
  busy: boolean;
}) {
  const t = useTranslations("intake");
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-gradient-to-r from-sunken/90 to-surface px-2.5 py-2 text-xs shadow-sm sm:text-sm">
      {caseId ? (
        <StatusChip tone="draft" className="font-mono text-xs">
          {caseNo ?? t("draftRef")}
        </StatusChip>
      ) : (
        <StatusChip tone="manual">{t("newDraft")}</StatusChip>
      )}
      <span className="hidden h-4 w-px bg-line sm:inline" aria-hidden />
      <span
        className={cn("inline-flex items-center gap-1.5 text-ink-muted", dirty && "text-status-warn")}
        aria-live="polite"
      >
        {busy ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : dirty ? (
          <CloudOff className="size-4" aria-hidden />
        ) : (
          <Cloud className="size-4 text-status-good" aria-hidden />
        )}
        {busy ? t("saving") : dirty ? t("unsaved") : savedAt ? t("saved", { time: savedAt }) : t("autosaveHint")}
      </span>
    </div>
  );
}