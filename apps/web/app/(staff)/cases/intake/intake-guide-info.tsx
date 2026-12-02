"use client";

import { Button, Dialog, DialogContent, cn } from "@pp/ui";
import { CircleHelp, Lightbulb } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

const TIPS = ["tip1", "tip2", "tip3"] as const;

export function IntakeGuideInfo({ className }: { className?: string }) {
  const t = useTranslations("intake");
  const tc = useTranslations("common");
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className={cn(
          "size-9 shrink-0 rounded-full p-0 text-brand hover:bg-brand/10 hover:text-brand",
          className,
        )}
        aria-label={t("guideInfoLabel")}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <CircleHelp className="size-5" aria-hidden />
      </Button>
      <DialogContent
        title={t("guideTitle")}
        description={t("newIntro")}
        closeLabel={tc("close")}
      >
        <div className="flex items-start gap-3 rounded-lg border border-line bg-sunken/50 px-3 py-2.5">
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-brand/10 text-brand">
            <Lightbulb className="size-4" aria-hidden />
          </span>
          <p className="text-sm leading-snug text-ink-muted">{t("mandatoryLegend")}</p>
        </div>
        <ol className="mt-1 flex flex-col gap-3">
          {TIPS.map((key, i) => (
            <li key={key} className="flex gap-3 text-sm leading-snug text-ink">
              <span
                className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white"
                aria-hidden
              >
                {i + 1}
              </span>
              <span className="pt-0.5 text-ink-muted">{t(`guide.${key}`)}</span>
            </li>
          ))}
        </ol>
      </DialogContent>
    </Dialog>
  );
}