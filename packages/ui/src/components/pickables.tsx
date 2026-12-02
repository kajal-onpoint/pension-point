"use client";

import { Calendar as CalendarIcon, Check, ChevronDown } from "lucide-react";
import { Select as RSelect, Popover as RPopover } from "radix-ui";
import { useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DayPicker } from "react-day-picker";
import { cn } from "../cn.js";
import { formatDate, tryFormatDate } from "../format.js";
import { buttonVariants } from "./button.js";
import { FieldContext } from "./field-context.js";

export interface SelectOption {
  value: string;
  label: ReactNode;
}

export interface SelectMenuProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  onBlur?: () => void;
  id?: string;
  className?: string;
  size?: "sm" | "md";
  "aria-label"?: string;
  "aria-invalid"?: boolean;
}

type ControlA11y = {
  id?: string | undefined;
  "aria-describedby"?: string | undefined;
  "aria-label"?: string | undefined;
  "aria-invalid"?: boolean | undefined;
  "aria-required"?: boolean | undefined;
};

function useFieldA11y(props: ControlA11y): ControlA11y {
  const field = useContext(FieldContext);
  if (!field) return props;
  const describedBy = [props["aria-describedby"], field.hintId, field.errorId]
    .filter(Boolean)
    .join(" ");
  return {
    ...props,
    id: props.id ?? field.id,
    "aria-describedby": describedBy || undefined,
    "aria-invalid": field.invalid || props["aria-invalid"] || undefined,
    "aria-required": field.required || undefined,
  };
}

/** Radix/shadcn-style select for data-entry forms. */
export function SelectMenu({
  value,
  onChange,
  options,
  placeholder = "Choose…",
  disabled,
  onBlur,
  className,
  size = "md",
  ...props
}: SelectMenuProps) {
  const a11y = useFieldA11y(props);
  const height = size === "sm" ? "h-10 text-sm" : "h-11 text-base";
  const current = value || undefined;

  return (
    <RSelect.Root
      value={current}
      onValueChange={onChange}
      onOpenChange={(open) => {
        if (!open) onBlur?.();
      }}
      disabled={disabled}
    >
      <RSelect.Trigger
        {...a11y}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-lg border border-line-strong px-3 font-medium shadow-sm",
          "bg-[linear-gradient(to_bottom,var(--color-surface)_0%,color-mix(in_oklab,var(--color-sunken)_35%,var(--color-surface))_100%)]",
          "hover:border-brand/40 hover:shadow",
          "focus-visible:border-brand focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-brand/25",
          "disabled:cursor-not-allowed disabled:opacity-70",
          "[&_[data-placeholder]]:text-ink-muted/80",
          height,
          className,
        )}
      >
        <RSelect.Value placeholder={placeholder} />
        <RSelect.Icon className="text-brand">
          <ChevronDown className="size-4 opacity-80" aria-hidden />
        </RSelect.Icon>
      </RSelect.Trigger>
      <RSelect.Portal>
        <RSelect.Content
          position="popper"
          sideOffset={4}
          className={cn(
            "z-50 max-h-[min(18rem,50vh)] min-w-[var(--radix-select-trigger-width)] overflow-hidden",
            "rounded-lg border border-line bg-surface shadow-lg",
            "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0",
          )}
        >
          <RSelect.Viewport className="p-1">
            {options.map((o) => (
              <RSelect.Item
                key={o.value}
                value={o.value}
                className={cn(
                  "relative flex cursor-pointer select-none items-center rounded-md py-2 pr-2 pl-8 text-sm outline-none",
                  "focus:bg-brand/10 data-[highlighted]:bg-brand/10 data-[state=checked]:font-semibold",
                )}
              >
                <span className="absolute left-2 flex size-4 items-center justify-center">
                  <RSelect.ItemIndicator>
                    <Check className="size-4 text-brand" aria-hidden />
                  </RSelect.ItemIndicator>
                </span>
                <RSelect.ItemText>{o.label}</RSelect.ItemText>
              </RSelect.Item>
            ))}
          </RSelect.Viewport>
        </RSelect.Content>
      </RSelect.Portal>
    </RSelect.Root>
  );
}

function parseIsoDate(iso: string | undefined): Date | undefined {
  if (!iso) return undefined;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return undefined;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${mo}-${day}`;
}

function toMonthValue(iso: string | undefined): string {
  if (!iso) return "";
  return iso.slice(0, 7);
}

function monthIso(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-01`;
}

export interface DatePickerProps {
  value: string;
  onChange: (iso: string | null) => void;
  placeholder?: string;
  disabled?: boolean;
  onBlur?: () => void;
  id?: string;
  className?: string;
  mode?: "date" | "month";
  /** First year in the year dropdown (default: today − 85). */
  fromYear?: number;
  /** Last year in the year dropdown (default: today + 2). */
  toYear?: number;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
}

/** react-day-picker dropdowns: invisible native select; caption_label is the visible control. */
const calendarClassNames = {
  root: "w-full",
  months: "relative flex w-full flex-col",
  month: "relative grid w-full gap-2",
  month_caption: "relative mb-2 flex h-9 w-full items-center justify-center pe-[4.25rem]",
  dropdowns: "relative inline-flex items-center justify-center gap-2",
  dropdown_root: cn(
    "relative inline-flex min-h-9 items-center",
    "[&_select:focus-visible+span]:ring-2 [&_select:focus-visible+span]:ring-brand/30",
  ),
  dropdown:
    "absolute inset-0 z-[2] m-0 h-full w-full cursor-pointer appearance-none border-0 bg-transparent p-0 opacity-0",
  months_dropdown: "",
  years_dropdown: "",
  caption_label: cn(
    "pointer-events-none relative z-[1] inline-flex h-9 w-auto min-w-[5.25rem] items-center justify-between gap-1.5",
    "whitespace-nowrap rounded-md border border-line-strong bg-surface px-2 text-sm font-medium capitalize shadow-sm",
  ),
  chevron: "size-4 shrink-0 fill-current text-ink-muted",
  nav: "absolute end-0 top-0 flex h-9 items-center gap-0.5",
  button_previous:
    "inline-flex size-8 items-center justify-center rounded-md border border-line bg-surface hover:bg-sunken disabled:opacity-40",
  button_next:
    "inline-flex size-8 items-center justify-center rounded-md border border-line bg-surface hover:bg-sunken disabled:opacity-40",
  month_grid: "w-full border-collapse",
  weekdays: "grid grid-cols-7 gap-0",
  weekday: "text-center text-xs font-medium text-ink-muted",
  week: "mt-1 grid grid-cols-7 gap-0",
  day: "p-0 text-center",
  day_button: cn(
    "inline-flex size-9 items-center justify-center rounded-md text-sm",
    "hover:bg-brand/10 focus-visible:bg-brand/15 focus-visible:outline-none",
    "aria-selected:bg-brand aria-selected:font-semibold aria-selected:text-on-brand",
  ),
  selected: "bg-brand text-on-brand",
  today: "border border-brand/50",
  outside: "text-ink-muted/50",
  disabled: "text-ink-muted/40",
};

/** Popover calendar (shadcn pattern) storing YYYY-MM-DD. */
export function DatePicker({
  value,
  onChange,
  placeholder = "DD/MM/YYYY",
  disabled,
  onBlur,
  className,
  mode = "date",
  fromYear,
  toYear,
  ...props
}: DatePickerProps) {
  const a11y = useFieldA11y(props);
  const [open, setOpen] = useState(false);
  const yearSpan = useMemo(() => {
    const y = new Date().getFullYear();
    return { start: fromYear ?? y - 85, end: toYear ?? y + 2 };
  }, [fromYear, toYear]);
  const selected = parseIsoDate(value);
  const [viewMonth, setViewMonth] = useState<Date>(() => selected ?? new Date());
  // Sync only when the bound ISO value changes (not when `selected` is a new Date instance each render).
  useEffect(() => {
    if (!value) return;
    const d = parseIsoDate(value);
    if (d) setViewMonth(d);
  }, [value]);
  const display = selected
    ? mode === "month"
      ? tryFormatDate(value?.trim() ? value : toIsoDate(selected))
      : formatDate(toIsoDate(selected))
    : null;

  const yearOptions = useMemo(() => {
    const out: number[] = [];
    for (let y = yearSpan.start; y <= yearSpan.end; y++) out.push(y);
    return out;
  }, [yearSpan]);

  const monthOptions = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        value: String(i),
        label: new Date(2000, i, 1).toLocaleDateString(undefined, { month: "long" }),
      })),
    [],
  );

  const monthOnly =
    mode === "month" && value ? /^(\d{4})-(\d{2})/.exec(value) : null;
  const monthYear = monthOnly ? Number(monthOnly[1]) : new Date().getFullYear();
  const monthIndex = monthOnly ? Number(monthOnly[2]) - 1 : new Date().getMonth();

  return (
    <RPopover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          const d = parseIsoDate(value);
          if (d) setViewMonth(d);
        }
        if (!next) onBlur?.();
      }}
    >
      <RPopover.Trigger asChild disabled={disabled}>
        <button
          type="button"
          id={a11y.id}
          aria-describedby={a11y["aria-describedby"]}
          aria-invalid={a11y["aria-invalid"]}
          aria-required={a11y["aria-required"]}
          aria-label={props["aria-label"]}
          className={cn(
            buttonVariants({ variant: "outline", size: "md" }),
            "w-full justify-start gap-2 border-line-strong font-normal shadow-sm",
            !display && "text-ink-muted",
            className,
          )}
        >
          <CalendarIcon className="size-4 shrink-0 text-brand" aria-hidden />
          <span className="truncate">{display ?? placeholder}</span>
        </button>
      </RPopover.Trigger>
      <RPopover.Portal>
        <RPopover.Content
          sideOffset={4}
          align="start"
          className={cn(
            "z-50 w-auto rounded-lg border border-line bg-surface p-3 shadow-lg outline-none",
            "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0",
          )}
        >
          {mode === "date" ? (
            <DayPicker
              mode="single"
              selected={selected}
              month={viewMonth}
              onMonthChange={setViewMonth}
              captionLayout="dropdown"
              navLayout="after"
              startMonth={new Date(yearSpan.start, 0, 1)}
              endMonth={new Date(yearSpan.end, 11, 31)}
              onSelect={(d) => {
                onChange(d ? toIsoDate(d) : null);
                setOpen(false);
              }}
              classNames={calendarClassNames}
            />
          ) : (
            <div className="flex min-w-[16rem] flex-col gap-3">
              <label className="text-xs font-semibold text-ink-muted">
                Year
                <SelectMenu
                  className="mt-1"
                  value={String(monthYear)}
                  onChange={(y) => onChange(monthIso(Number(y), monthIndex))}
                  options={yearOptions.map((y) => ({ value: String(y), label: y }))}
                />
              </label>
              <label className="text-xs font-semibold text-ink-muted">
                Month
                <SelectMenu
                  className="mt-1"
                  value={String(monthIndex)}
                  onChange={(m) => {
                    onChange(monthIso(monthYear, Number(m)));
                    setOpen(false);
                  }}
                  options={monthOptions}
                />
              </label>
              {value ? (
                <button
                  type="button"
                  className="text-left text-xs font-medium text-brand-2 underline underline-offset-2"
                  onClick={() => {
                    onChange(null);
                    setOpen(false);
                  }}
                >
                  Clear
                </button>
              ) : null}
            </div>
          )}
        </RPopover.Content>
      </RPopover.Portal>
    </RPopover.Root>
  );
}

export { toMonthValue, toIsoDate as isoFromDate };