"use client";

import {
  createContext,
  useContext,
  useId,
  type InputHTMLAttributes,
  type LabelHTMLAttributes,
  type ReactNode,
  type Ref,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "../cn.js";

interface FieldContextValue {
  id: string;
  hintId?: string;
  errorId?: string;
  invalid: boolean;
  required: boolean;
}

const FieldContext = createContext<FieldContextValue | null>(null);

/** Props every control picks up from its surrounding <Field>. */
function useFieldControl(props: {
  id?: string | undefined;
  "aria-describedby"?: string | undefined;
}) {
  const field = useContext(FieldContext);
  if (!field) return {};
  const describedBy = [props["aria-describedby"], field.hintId, field.errorId]
    .filter(Boolean)
    .join(" ");
  return {
    id: props.id ?? field.id,
    "aria-describedby": describedBy || undefined,
    "aria-invalid": field.invalid || undefined,
    "aria-required": field.required || undefined,
  };
}

export interface FieldProps {
  label: ReactNode;
  /** Help text under the label, e.g. "DD/MM/YYYY". */
  hint?: ReactNode;
  /** Validation message (already translated). Presence marks the control invalid. */
  error?: ReactNode;
  required?: boolean;
  /** Override the generated control id (needed for error-summary links). */
  id?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Label + control + hint + error, wired with ids and aria attributes so screen readers
 * announce the hint and the error with the field.
 */
export function Field({
  label,
  hint,
  error,
  required = false,
  id,
  className,
  children,
}: FieldProps) {
  const auto = useId();
  const controlId = id ?? `f${auto}`;
  const ctx: FieldContextValue = {
    id: controlId,
    invalid: Boolean(error),
    required,
    ...(hint ? { hintId: `${controlId}-hint` } : {}),
    ...(error ? { errorId: `${controlId}-error` } : {}),
  };
  return (
    <FieldContext.Provider value={ctx}>
      <div className={cn("flex flex-col gap-1.5", className)}>
        <Label htmlFor={controlId}>
          {label}
          {required ? (
            <span aria-hidden className="ml-0.5 text-status-bad">
              *
            </span>
          ) : null}
        </Label>
        {hint ? (
          <p id={ctx.hintId} className="text-sm text-ink-muted">
            {hint}
          </p>
        ) : null}
        {children}
        {error ? (
          <p id={ctx.errorId} className="text-sm font-medium text-status-bad">
            {error}
          </p>
        ) : null}
      </div>
    </FieldContext.Provider>
  );
}

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("text-sm font-semibold text-ink", className)} {...props} />;
}

const control = [
  "w-full rounded-md border border-line-strong bg-surface px-3 text-base text-ink",
  "placeholder:text-ink-muted/70 transition-[border-color,box-shadow] duration-150",
  "hover:border-ink-muted focus-visible:border-brand-2 focus-visible:outline-none",
  "focus-visible:ring-3 focus-visible:ring-brand-2/25",
  "aria-invalid:border-status-bad aria-invalid:ring-status-bad/20",
  "disabled:cursor-not-allowed disabled:bg-sunken disabled:opacity-70",
].join(" ");

export function Input({
  className,
  ref,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  const a11y = useFieldControl(props);
  return (
    <input
      ref={ref}
      className={cn(control, "h-11 read-only:bg-sunken", className)}
      {...props}
      {...a11y}
    />
  );
}

export function Textarea({
  className,
  ref,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: Ref<HTMLTextAreaElement> }) {
  const a11y = useFieldControl(props);
  return (
    <textarea
      ref={ref}
      className={cn(control, "min-h-24 py-2 read-only:bg-sunken", className)}
      {...props}
      {...a11y}
    />
  );
}

/** Native select: fully accessible and fast for long code lists (designations, IFSC). */
export function Select({
  className,
  ref,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { ref?: Ref<HTMLSelectElement> }) {
  const a11y = useFieldControl(props);
  return <select ref={ref} className={cn(control, "h-11 pr-8", className)} {...props} {...a11y} />;
}

export interface ErrorSummaryProps {
  title: ReactNode;
  /** Field id → message. Each item links to its field (docs/11 §6). */
  errors: { fieldId: string; message: ReactNode }[];
  className?: string;
}

/** Listed at the top of a form after a failed submit; focus moves here. */
export function ErrorSummary({ title, errors, className }: ErrorSummaryProps) {
  if (errors.length === 0) return null;
  return (
    <div
      role="alert"
      tabIndex={-1}
      className={cn("rounded-lg border-2 border-status-bad bg-surface p-4", className)}
    >
      <p className="font-semibold text-status-bad">{title}</p>
      <ul className="mt-2 list-disc pl-5">
        {errors.map((e) => (
          <li key={e.fieldId}>
            <a className="text-brand-2 underline underline-offset-2" href={`#${e.fieldId}`}>
              {e.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
