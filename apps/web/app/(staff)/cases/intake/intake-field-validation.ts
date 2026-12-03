/**
 * Client-side format checks while typing (Zod rules in packages/shared mirror these).
 * Returns an i18n key under intake.validate.*, or null when valid / empty optional.
 */
const PAN = /^[A-Z]{5}\d{4}[A-Z]$/;
const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const MOBILE = /^[6-9]\d{9}$/;
const AADHAAR4 = /^\d{4}$/;
const PIN = /^\d{6}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function str(v: unknown): string {
  if (v === null || v === undefined) return "";
  return String(v).trim();
}

export function intakeValueEmpty(v: unknown): boolean {
  return v === null || v === undefined || v === "";
}

/** True when client-side format + required checks pass (stale API readiness can be hidden). */
export function intakeFieldLocallyValid(
  key: string,
  value: unknown,
  required: boolean,
  row?: Record<string, unknown>,
  tableCtx?: ServiceTableContext,
): boolean {
  if (row && key.startsWith("service.breaks.")) {
    const tableKey = validateIntakeTableField(key, row, required, tableCtx);
    if (tableKey) return false;
    return true;
  }
  if (required && intakeValueEmpty(value)) return false;
  if (!intakeValueEmpty(value) && validateIntakeField(key, value)) return false;
  return true;
}

export function validateIntakeField(key: string, value: unknown): string | null {
  const s = str(value);
  if (!s) return null;

  switch (key) {
    case "personal.pan": {
      const pan = s.toUpperCase();
      return PAN.test(pan) ? null : "validate.pan";
    }
    case "personal.mobile":
      return MOBILE.test(s) ? null : "validate.mobile";
    case "personal.email":
      return EMAIL.test(s) ? null : "validate.email";
    case "personal.aadhaarLast4":
      return AADHAAR4.test(s) ? null : "validate.aadhaarLast4";
    case "bank.ifsc":
      return IFSC.test(s.toUpperCase()) ? null : "validate.ifsc";
    case "bank.accountLast4":
      return AADHAAR4.test(s) ? null : "validate.accountLast4";
    case "personal.presentAddress.pin":
    case "personal.postRetirementAddress.pin":
      return PIN.test(s) ? null : "validate.pin";
    case "commutation.pct":
    case "case.commutationPct": {
      const n = Number(s);
      if (Number.isNaN(n) || n < 0 || n > 100) return "validate.commutationPct";
      return null;
    }
    default:
      if (key.endsWith(".pin")) return PIN.test(s) ? null : "validate.pin";
      if (key.endsWith("heightCm") && s) {
        const n = Number(s);
        if (Number.isNaN(n) || n < 0 || n > 300) return "validate.heightCm";
      }
      return null;
  }
}

export interface DateChain {
  dateOfBirth: string;
  dateOfJoining: string;
  eventDate: string;
}

export interface ServiceTableContext {
  dateOfJoining: string;
  eventDate: string;
}

/** Row-level checks for service.breaks.* columns (mirrors caseReadiness structural rules). */
export function validateIntakeTableField(
  fieldKey: string,
  row: Record<string, unknown>,
  required: boolean,
  ctx?: ServiceTableContext,
): string | null {
  const col = fieldKey.split(".").pop() ?? "";
  const v = row[col];
  if (required && intakeValueEmpty(v)) return "validate.required";

  if (!fieldKey.startsWith("service.breaks.")) return null;

  const from = str(row.fromDate);
  const to = str(row.toDate);
  if (col === "toDate" && from && to && to < from) return "validate.breakDateOrder";
  if (col === "fromDate" && from && to && to < from) return "validate.breakDateOrder";

  if (ctx?.dateOfJoining && ctx.eventDate && from && to) {
    if (from < ctx.dateOfJoining || to > ctx.eventDate) return "validate.breakOutsideService";
  }

  if (col === "condonationOrderRef" && row.condoned === true && intakeValueEmpty(v))
    return "validate.condonationRequired";

  if (col === "breakType" && intakeValueEmpty(v)) return "validate.required";

  return null;
}

export function validateDateChain(c: DateChain): { fieldId: string; key: string }[] {
  const out: { fieldId: string; key: string }[] = [];
  const { dateOfBirth: dob, dateOfJoining: doj, eventDate: ev } = c;
  if (dob && doj && doj <= dob)
    out.push({ fieldId: "in-case-dateOfJoining", key: "validate.dojAfterDob" });
  if (doj && ev && ev < doj)
    out.push({ fieldId: "in-case-eventDate", key: "validate.eventAfterDoj" });
  return out;
}