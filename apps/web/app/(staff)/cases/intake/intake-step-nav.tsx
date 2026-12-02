"use client";

import { type IntakeStep } from "@pp/shared";
import { cn } from "@pp/ui";
import { CheckCircle2, Lock } from "lucide-react";
import { useTranslations } from "next-intl";

export function IntakeStepNav({
  steps,
  step,
  onStep,
  errorsByStep,
  caseId,
}: {
  steps: IntakeStep[];
  step: IntakeStep;
  onStep: (s: IntakeStep) => void;
  errorsByStep: Map<IntakeStep, number>;
  caseId: string | null;
}) {
  const t = useTranslations("intake");
  const idx = steps.indexOf(step);
  const progress = Math.round(((idx + 1) / steps.length) * 100);

  return (
    <nav aria-label={t("stepsLabel")} className="overflow-hidden rounded-lg border border-line bg-surface shadow-sm">
      <div className="border-b border-line bg-gradient-to-r from-brand/[0.08] via-surface to-brand/[0.04] px-4 py-3 sm:px-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-ink">{t("stepProgress", { current: idx + 1, total: steps.length, label: t(`step.${step}`) })}</p>
          <p className="text-xs font-medium tabular text-ink-muted">{t("progressPct", { pct: progress })}</p>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={t("stepsLabel")}>
          <div className="h-full rounded-full bg-brand transition-[width] duration-300 ease-out" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <ol
        className={cn(
          "flex min-w-0 snap-x snap-mandatory items-stretch gap-0 overflow-x-auto p-2 sm:p-3",
          "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden",
        )}
      >
        {steps.map((s, i) => {
          const active = s === step;
          const locked = !caseId && s !== "employee";
          const complete = caseId && (errorsByStep.get(s) ?? 0) === 0 && s !== "review";
          const doneComplete = !active && !locked && complete;
          const n = errorsByStep.get(s) ?? 0;
          return (
            <li key={s} className="flex min-w-[7.5rem] flex-1 snap-start items-stretch">
              <button
                type="button"
                onClick={() => onStep(s)}
                disabled={locked}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "group relative flex min-h-[4.5rem] w-full flex-col items-center justify-center gap-1 rounded-md border px-2 py-2 text-center transition-all",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                  active && "z-[1] border-brand bg-brand text-white shadow-md",
                  !active && !locked && !doneComplete && "border-line bg-surface hover:border-brand/40 hover:bg-brand/[0.04]",
                  locked && "cursor-not-allowed border-dashed border-line bg-sunken/50 opacity-60",
                  doneComplete && "border-status-ok/60 bg-status-ok/15 hover:bg-status-ok/20",
                )}
              >
                <span
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full border-2 text-xs font-bold tabular",
                    active && "border-white/50 bg-white/20",
                    doneComplete && "border-status-ok bg-status-ok text-white",
                    !active && !complete && "border-line-strong bg-sunken text-ink-muted",
                  )}
                  aria-hidden
                >
                  {locked ? <Lock className="size-3.5" /> : complete && !active ? <CheckCircle2 className="size-4" /> : i + 1}
                </span>
                <span
                  className={cn(
                    "line-clamp-2 text-[11px] leading-tight font-semibold sm:text-xs",
                    active ? "text-white" : doneComplete ? "text-status-ok" : "text-ink",
                  )}
                >
                  {t(`step.${s}`)}
                </span>
                {caseId && s !== "review" && n > 0 ? (
                  <span
                    className={cn(
                      "absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full text-[10px] font-bold tabular",
                      active ? "bg-white text-status-bad" : "bg-status-bad text-white",
                    )}
                  >
                    {n}
                  </span>
                ) : null}
              </button>
              {i < steps.length - 1 ? (
                <span className="hidden w-2 shrink-0 self-center sm:block" aria-hidden>
                  <span className="block h-px w-full bg-line-strong" />
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function IntakeStepHeader({ step, index }: { step: IntakeStep; index: number }) {
  const t = useTranslations("intake");
  const hintKey = `stepHint.${step}` as const;
  return (
    <header className="mb-6 flex flex-col gap-3 border-b-2 border-brand/20 pb-5 sm:flex-row sm:items-start sm:gap-4">
      <div
        className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-brand text-lg font-bold text-white shadow-sm tabular"
        aria-hidden
      >
        {index + 1}
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="text-xl font-semibold tracking-tight text-ink">{t(`step.${step}`)}</h2>
        {t.has(hintKey) ? <p className="mt-1 text-sm leading-relaxed text-ink-muted">{t(hintKey)}</p> : null}
      </div>
    </header>
  );
}