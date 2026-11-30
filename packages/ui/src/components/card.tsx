import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../cn.js";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-lg border border-line bg-surface text-ink", className)}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex flex-wrap items-center gap-3 border-b border-line px-4 py-3", className)}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("text-lg font-semibold tracking-tight", className)} {...props} />;
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-4", className)} {...props} />;
}

export interface StatCardProps extends HTMLAttributes<HTMLDivElement> {
  label: string;
  value: ReactNode;
  /** Optional context line, e.g. "+3 since last month". */
  hint?: ReactNode;
  tone?: "default" | "bad" | "ok";
}

/** A KPI tile for dashboards and the monthly "What changed" summary. */
export function StatCard({
  label,
  value,
  hint,
  tone = "default",
  className,
  ...props
}: StatCardProps) {
  return (
    <Card className={cn("flex flex-col gap-1 px-4 py-3", className)} {...props}>
      <span className="text-sm text-ink-muted">{label}</span>
      <span
        className={cn(
          "tabular text-2xl font-semibold whitespace-nowrap",
          tone === "bad" && "text-status-bad",
          tone === "ok" && "text-status-ok",
        )}
      >
        {value}
      </span>
      {hint ? <span className="text-sm text-ink-muted">{hint}</span> : null}
    </Card>
  );
}
