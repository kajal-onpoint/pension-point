import type { HTMLAttributes } from "react";
import { cn } from "../cn.js";
import { amountInWords, formatInr } from "../format.js";

export interface MoneyProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  /** Decimal string from the API (numeric(14,2)). Never a JS number. */
  amount: string;
  /** Show paise (default true). */
  paise?: boolean;
  /** Render the amount in words beneath, as on orders (CLAUDE.md §2.10). */
  words?: boolean;
  /** Colour negatives / deductions. */
  signed?: boolean;
}

/** ₹ amount with Indian grouping and tabular figures. */
export function Money({
  amount,
  paise = true,
  words = false,
  signed = false,
  className,
  ...props
}: MoneyProps) {
  const negative = amount.startsWith("-");
  const text = formatInr(amount, { paise });
  return (
    <span className={cn("inline-flex flex-col", className)} {...props}>
      <span
        className={cn("tabular whitespace-nowrap", signed && negative && "text-status-bad")}
        data-amount={amount}
      >
        {text}
      </span>
      {words ? <span className="text-sm text-ink-muted">{amountInWords(amount)}</span> : null}
    </span>
  );
}
