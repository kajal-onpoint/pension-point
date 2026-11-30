import { cn } from "../cn.js";

export interface DraftWatermarkProps {
  /** Translated label, e.g. "DRAFT / SAMPLE". */
  label: string;
  className?: string;
}

/**
 * Faint diagonal watermark over the whole viewport until the tenant goes live
 * (CLAUDE.md §2.11, PP-0-5). Purely visual: the header's environment badge carries the
 * same text for screen readers, so this one is aria-hidden. It also prints.
 */
export function DraftWatermark({ label, className }: DraftWatermarkProps) {
  return (
    <div
      aria-hidden
      data-pp-watermark
      className={cn(
        "pointer-events-none fixed inset-0 z-30 grid place-items-center overflow-hidden select-none",
        className,
      )}
    >
      <span className="-rotate-[24deg] text-[clamp(3rem,11vw,9rem)] font-bold whitespace-nowrap text-ink opacity-[0.045]">
        {label}
      </span>
    </div>
  );
}
