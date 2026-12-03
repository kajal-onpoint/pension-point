"use client";

import { type IntakeStep } from "@pp/shared";
import { Tooltip, TooltipProvider, cn } from "@pp/ui";
import { Check, Lock } from "lucide-react";
import { useTranslations } from "next-intl";

function stepHintKey(step: IntakeStep) {
  return `stepHint.${step}` as const;
}

type StepNavProps = {
  steps: IntakeStep[];
  step: IntakeStep;
  onStep: (s: IntakeStep) => void;
  errorsByStep: Map<IntakeStep, number>;
  caseId: string | null;
  layout?: "horizontal" | "vertical";
  /** When false, only the step list renders (progress is shown via `IntakeStepProgress`). */
  showProgress?: boolean;
};

/** Full-width step progress (sits above the form grid, not inside the step sidebar). */
export function IntakeStepProgress({
  steps,
  step,
  className,
}: {
  steps: IntakeStep[];
  step: IntakeStep;
  className?: string;
}) {
  const idx = steps.indexOf(step);
  const progress = Math.round(((idx + 1) / steps.length) * 100);
  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-line/80 bg-surface shadow-sm",
        className,
      )}
    >
      <StepProgressHeader idx={idx} total={steps.length} step={step} progress={progress} />
    </div>
  );
}

function StepProgressHeader({
  idx,
  total,
  step,
  progress,
}: {
  idx: number;
  total: number;
  step: IntakeStep;
  progress: number;
}) {
  const t = useTranslations("intake");
  return (
    <div className="bg-gradient-to-b from-sunken/40 to-surface px-3 py-2.5 sm:px-4">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-xs font-medium text-ink sm:text-sm">
          {t("stepProgress", {
            current: idx + 1,
            total,
            label: t(`step.${step}`),
          })}
        </p>
        <p className="text-[11px] font-semibold tabular text-brand sm:text-xs">
          {t("progressPct", { pct: progress })}
        </p>
      </div>
      <div
        className="h-1 overflow-hidden rounded-full bg-line/60"
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={t("stepsLabel")}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand to-brand/80 transition-[width] duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

function getStepVisual(
  s: IntakeStep,
  step: IntakeStep,
  i: number,
  idx: number,
  errorsByStep: Map<IntakeStep, number>,
  caseId: string | null,
) {
  const active = s === step;
  const locked = !caseId && s !== "employee";
  const errorCount = errorsByStep.get(s) ?? 0;
  const hasErrors = caseId && s !== "review" && errorCount > 0;
  const complete = caseId && errorCount === 0 && s !== "review";
  const doneComplete = !active && !locked && complete;
  const segmentFilled = idx > i;
  return {
    active,
    locked,
    errorCount,
    hasErrors,
    doneComplete,
    segmentFilled,
  };
}

export function IntakeStepNav({
  steps,
  step,
  onStep,
  errorsByStep,
  caseId,
  layout = "horizontal",
  showProgress = true,
}: StepNavProps) {
  const t = useTranslations("intake");
  const idx = steps.indexOf(step);
  const progress = Math.round(((idx + 1) / steps.length) * 100);

  const stepCircle = (
    s: IntakeStep,
    i: number,
    { active, locked, errorCount, hasErrors, doneComplete }: ReturnType<typeof getStepVisual>,
  ) => (
    <span
      className={cn(
        "relative z-[1] flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular transition-shadow sm:size-10 sm:text-sm",
        "border-2 bg-surface shadow-sm",
        active && "border-brand bg-brand text-white shadow-md shadow-brand/25",
        doneComplete && "border-status-ok bg-status-ok text-white",
        hasErrors && !active && "border-status-bad/80 bg-status-bad/10 text-status-bad",
        !active && !doneComplete && !hasErrors && !locked && "border-line text-ink-muted",
        locked && "border-line bg-sunken text-ink-muted",
      )}
      aria-hidden
    >
      {locked ? (
        <Lock className="size-3.5 sm:size-4" strokeWidth={2.25} />
      ) : doneComplete ? (
        <Check className="size-4 sm:size-[1.125rem]" strokeWidth={2.5} />
      ) : (
        i + 1
      )}
      {hasErrors ? (
        <span
          className={cn(
            "absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full px-1 py-px text-[10px] font-bold tabular",
            active ? "bg-white text-status-bad ring-2 ring-brand" : "bg-status-bad text-white",
          )}
        >
          {errorCount}
        </span>
      ) : null}
    </span>
  );

  return (
    <nav
      aria-label={t("stepsLabel")}
      className="overflow-hidden rounded-xl border border-line/80 bg-surface shadow-sm"
    >
      {showProgress ? (
        <div className="border-b border-line/70">
          <StepProgressHeader idx={idx} total={steps.length} step={step} progress={progress} />
        </div>
      ) : null}

      <TooltipProvider>
        {layout === "vertical" ? (
          <ol
            className={cn(
              "flex max-h-[min(70vh,calc(100dvh-12rem))] flex-col gap-0 overflow-y-auto overscroll-contain px-2 py-3",
              "[scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-line-strong",
            )}
          >
            {steps.map((s, i) => {
              const visual = getStepVisual(s, step, i, idx, errorsByStep, caseId);
              const hintKey = stepHintKey(s);
              const hint = t.has(hintKey) ? t(hintKey) : null;
              const tooltipContent = visual.locked ? t("stepLockedHint") : hint;

              const stepButton = (
                <button
                  type="button"
                  onClick={() => onStep(s)}
                  disabled={visual.locked}
                  aria-current={visual.active ? "step" : undefined}
                  aria-disabled={visual.locked || undefined}
                  title={visual.locked ? t("stepLockedHint") : undefined}
                  className={cn(
                    "flex w-full min-w-0 items-start gap-2.5 rounded-lg px-2 py-2 text-left transition-colors",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                    visual.active && "bg-brand/[0.08] ring-1 ring-brand/20",
                    !visual.active && !visual.locked && "hover:bg-sunken/60",
                    visual.locked && "cursor-not-allowed opacity-55",
                  )}
                >
                  <span className="pt-0.5">{stepCircle(s, i, visual)}</span>
                  <span className="min-w-0 flex-1 pt-1.5">
                    <span
                      className={cn(
                        "block text-sm leading-snug font-medium",
                        visual.active && "font-semibold text-brand",
                        visual.doneComplete && "text-status-ok",
                        visual.hasErrors && !visual.active && "text-status-bad",
                        !visual.active && !visual.doneComplete && !visual.hasErrors && "text-ink",
                      )}
                    >
                      {t(`step.${s}`)}
                    </span>
                    {visual.active && hint ? (
                      <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">{hint}</span>
                    ) : null}
                  </span>
                </button>
              );

              return (
                <li key={s} className="relative flex gap-0">
                  {i < steps.length - 1 ? (
                    <span
                      className={cn(
                        "pointer-events-none absolute top-10 left-[1.375rem] z-0 w-0.5 -translate-x-1/2 sm:left-[1.625rem]",
                        visual.segmentFilled ? "bottom-0 bg-brand/40" : "h-6 bg-line-strong/80",
                      )}
                      aria-hidden
                    />
                  ) : null}
                  <div className="relative z-[1] w-full">
                    {tooltipContent && !visual.locked ? (
                      <Tooltip
                        content={
                          <span className="block max-w-[16rem] text-left leading-snug">{tooltipContent}</span>
                        }
                      >
                        {stepButton}
                      </Tooltip>
                    ) : (
                      stepButton
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="bg-surface px-2 py-3 sm:px-3">
            <ol
              className={cn(
                "flex min-w-0 items-start gap-0 overflow-x-auto pb-0.5",
                "[scrollbar-width:thin] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-line-strong",
              )}
            >
              {steps.map((s, i) => {
                const visual = getStepVisual(s, step, i, idx, errorsByStep, caseId);
                const hintKey = stepHintKey(s);
                const hint = t.has(hintKey) ? t(hintKey) : null;
                const tooltipContent = visual.locked ? t("stepLockedHint") : hint;

                const stepButton = (
                  <button
                    type="button"
                    onClick={() => onStep(s)}
                    disabled={visual.locked}
                    aria-current={visual.active ? "step" : undefined}
                    aria-disabled={visual.locked || undefined}
                    title={visual.locked ? t("stepLockedHint") : undefined}
                    className={cn(
                      "group/step relative flex w-full flex-col items-center gap-1.5 rounded-lg px-1.5 py-1 transition-colors",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                      visual.active && "bg-brand/[0.06]",
                      !visual.active && !visual.locked && "hover:bg-sunken/60",
                      visual.locked && "cursor-not-allowed opacity-55",
                    )}
                  >
                    {stepCircle(s, i, visual)}
                    <span
                      className={cn(
                        "line-clamp-2 max-w-[5.5rem] text-center text-[10px] leading-tight font-medium sm:max-w-[6.75rem] sm:text-[11px]",
                        visual.active && "font-semibold text-brand",
                        visual.doneComplete && "text-status-ok",
                        visual.hasErrors && !visual.active && "text-status-bad",
                        !visual.active && !visual.doneComplete && !visual.hasErrors && "text-ink-muted",
                      )}
                    >
                      {t(`step.${s}`)}
                    </span>
                    {visual.active ? (
                      <span
                        className="absolute -bottom-0.5 left-1/2 h-0.5 w-8 -translate-x-1/2 rounded-full bg-brand"
                        aria-hidden
                      />
                    ) : null}
                  </button>
                );

                return (
                  <li key={s} className="flex min-w-0 flex-[1_1_0] items-start">
                    <div className="flex w-[4.25rem] shrink-0 flex-col sm:w-[5.25rem]">
                      {tooltipContent && !visual.locked ? (
                        <Tooltip
                          content={
                            <span className="block max-w-[16rem] text-left leading-snug">{tooltipContent}</span>
                          }
                        >
                          {stepButton}
                        </Tooltip>
                      ) : (
                        stepButton
                      )}
                    </div>
                    {i < steps.length - 1 ? (
                      <div
                        className="mt-[1.375rem] flex h-0.5 min-w-2 flex-1 items-center self-start px-0.5 sm:mt-[1.5rem]"
                        aria-hidden
                      >
                        <span className="relative block h-full w-full overflow-hidden rounded-full bg-line-strong/90">
                          <span
                            className={cn(
                              "absolute inset-y-0 left-0 rounded-full transition-[width] duration-500 ease-out",
                              visual.segmentFilled ? "w-full bg-brand/50" : "w-0 bg-brand",
                            )}
                          />
                        </span>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </TooltipProvider>
    </nav>
  );
}

export function IntakeStepHeader({ step, index }: { step: IntakeStep; index: number }) {
  const t = useTranslations("intake");
  const hintKey = stepHintKey(step);
  return (
    <header className="mb-3 flex items-start gap-3 border-b border-line/80 pb-3 sm:gap-3.5">
      <div
        className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-brand bg-brand text-sm font-bold text-white tabular shadow-sm shadow-brand/20 sm:size-10"
        aria-hidden
      >
        {index + 1}
      </div>
      <div className="min-w-0 flex-1 pt-0.5">
        <h2 className="text-base font-semibold tracking-tight text-ink sm:text-lg">{t(`step.${step}`)}</h2>
        {t.has(hintKey) ? (
          <p className="mt-1 text-xs leading-relaxed text-ink-muted sm:text-sm">{t(hintKey)}</p>
        ) : null}
      </div>
    </header>
  );
}