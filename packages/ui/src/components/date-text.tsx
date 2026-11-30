import type { HTMLAttributes } from "react";
import { formatDate } from "../format.js";

export interface DateTextProps extends Omit<HTMLAttributes<HTMLTimeElement>, "children"> {
  /** ISO date (YYYY-MM-DD) or timestamp. */
  value: string;
}

/** DD/MM/YYYY in a <time> element so assistive tech and copy-paste get the ISO value. */
export function DateText({ value, ...props }: DateTextProps) {
  return (
    <time dateTime={value.slice(0, 10)} className="tabular whitespace-nowrap" {...props}>
      {formatDate(value)}
    </time>
  );
}
