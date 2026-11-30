"use client";

import { Check, CornerUpLeft } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "../cn.js";

export type StageState = "done" | "current" | "upcoming" | "returned";

export interface Stage {
  key: string;
  label: ReactNode;
  state: StageState;
  /** e.g. "3 days" or the holder's designation. */
  meta?: ReactNode;
}

export interface StageTrackerProps {
  stages: Stage[];
  orientation?: "horizontal" | "vertical";
  /** Accessible name, e.g. "Approval stages" (translated). */
  label: string;
  className?: string;
}

/**
 * Approval progress for a case. Stages come from the tenant's published workflow definition
 * (CLAUDE.md §2.5), so this component only renders what it is given.
 */
export function StageTracker({
  stages,
  orientation = "horizontal",
  label,
  className,
}: StageTrackerProps) {
  const reduce = useReducedMotion();
  const doneCount = stages.filter((s) => s.state === "done").length;
  const progress = stages.length > 1 ? Math.min(doneCount / (stages.length - 1), 1) : 0;
  const vertical = orientation === "vertical";

  return (
    <nav aria-label={label} className={cn("relative", className)}>
      {/* Rail and animated fill sit behind the dots. */}
      <div
        aria-hidden
        className={cn(
          "absolute bg-line",
          vertical
            ? "top-3 bottom-3 left-[11px] w-0.5"
            : "top-[11px] right-[calc(50%/var(--n))] left-[calc(50%/var(--n))] h-0.5",
        )}
        style={{ ["--n" as string]: stages.length }}
      >
        <motion.div
          className={cn("bg-status-ok", vertical ? "w-full origin-top" : "h-full origin-left")}
          initial={false}
          animate={vertical ? { scaleY: progress } : { scaleX: progress }}
          transition={reduce ? { duration: 0 } : { duration: 0.45, ease: [0.2, 0, 0, 1] }}
          style={vertical ? { height: "100%" } : { width: "100%" }}
        />
      </div>
      <ol className={cn("relative flex", vertical ? "flex-col gap-4" : "flex-row")}>
        {stages.map((s) => (
          <li
            key={s.key}
            aria-current={s.state === "current" ? "step" : undefined}
            className={cn(
              "flex min-w-0 gap-2",
              vertical ? "flex-row items-start" : "flex-1 flex-col items-center text-center",
            )}
          >
            <span
              className={cn(
                "relative grid size-6 shrink-0 place-items-center rounded-full border-2 bg-surface",
                s.state === "done" && "border-status-ok bg-status-ok text-white",
                s.state === "current" && "border-brand-2 text-brand-2",
                s.state === "upcoming" && "border-line-strong",
                s.state === "returned" && "border-accent-2 bg-accent-2 text-on-accent-2",
              )}
            >
              {s.state === "done" ? (
                <Check aria-hidden className="size-3.5" strokeWidth={3} />
              ) : null}
              {s.state === "returned" ? <CornerUpLeft aria-hidden className="size-3.5" /> : null}
              {s.state === "current" ? (
                <>
                  <span className="size-2 rounded-full bg-brand-2" />
                  {reduce ? null : (
                    <span className="absolute inset-[-4px] animate-ping rounded-full border-2 border-brand-2/40 [animation-duration:2s]" />
                  )}
                </>
              ) : null}
            </span>
            <span className="flex min-w-0 flex-col">
              <span
                className={cn(
                  "text-sm leading-6",
                  s.state === "current" ? "font-semibold text-ink" : "text-ink-muted",
                )}
              >
                {s.label}
              </span>
              {s.meta ? <span className="text-sm text-ink-muted">{s.meta}</span> : null}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
