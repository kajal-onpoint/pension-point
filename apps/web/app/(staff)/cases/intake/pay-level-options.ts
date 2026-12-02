import {
  PAY_STRUCTURE_OF,
  type PayCommissionCode,
  type PayConcordanceRowView,
  type PayLevelInput,
  type PayMonth,
} from "@pp/shared";

/** Drop pay components that do not apply to the row's commission (or tenant default). */
export function sanitizePayMonthRow(month: PayMonth, defaultPc?: PayCommissionCode | null): PayMonth {
  const c = (month.payCommissionCode ?? defaultPc) as PayCommissionCode | undefined;
  if (!c) return month;
  const structure = PAY_STRUCTURE_OF[c];
  const next = { ...month };
  if (structure !== "PAY_BAND_GP") next.gradePay = undefined;
  if (structure === "SCALE") {
    /* dearness applies to 4PC/5PC scales */
  } else {
    next.dearnessPay = undefined;
  }
  if (structure !== "PAY_MATRIX") next.payCell = undefined;
  return next;
}

export function concordanceRowLabel(
  pc: PayCommissionCode,
  row: PayConcordanceRowView,
): string {
  switch (pc) {
    case "4PC":
      return row.pc4Scale ?? String(row.sn);
    case "5PC": {
      const g = row.pc5Grade;
      const s = row.pc5Scale;
      return g && s ? `${g} — ${s}` : (s ?? g ?? String(row.sn));
    }
    case "6PC": {
      const band = row.pc6PayBand;
      const gp = row.pc6GradePay;
      const ref = row.pc5Grade ?? row.pc5Scale;
      const core =
        band && gp != null ? `${band} / GP ${gp}` : (row.levelByCommission["6PC"] ?? band ?? String(row.sn));
      return ref ? `${core} (${ref})` : core;
    }
    case "7PC": {
      const lv = row.pc7Level;
      const range = row.pc7PayRange;
      if (lv && range) return `Level ${lv} · ${range}`;
      return row.levelByCommission["7PC"] ?? String(row.sn);
    }
    default:
      return String(row.sn);
  }
}

export function payMasterLevelLabel(pc: PayCommissionCode, level: PayLevelInput): string {
  if (level.label) return level.label;
  if (pc === "6PC" && level.band && level.grade_pay != null) {
    return `${level.band} / GP ${level.grade_pay}`;
  }
  if (pc === "6PC" && level.code.includes("/")) return level.code.replace("/", " / GP ");
  if (level.scale) return level.scale;
  return level.code;
}

/** Rows whose stored 6PC level matches the case level code. */
export function concordanceRowsForLevel(
  rows: PayConcordanceRowView[],
  pc: PayCommissionCode,
  levelCode: string | null | undefined,
): PayConcordanceRowView[] {
  if (!levelCode) return [];
  return rows.filter((r) => r.levelByCommission[pc] === levelCode);
}

export function matchConcordanceRowSn(
  rows: PayConcordanceRowView[],
  pc: PayCommissionCode,
  levelCode: string | null | undefined,
  gradePay: number | null | undefined,
): number | null {
  if (!levelCode) return null;
  const matches = concordanceRowsForLevel(rows, pc, levelCode);
  if (!matches.length) return null;
  if (pc === "6PC" && gradePay != null) {
    const gp = matches.find((r) => r.pc6GradePay === gradePay);
    if (gp) return gp.sn;
  }
  return matches[0]!.sn;
}

export function gradePayChoicesForLevel(
  rows: PayConcordanceRowView[],
  levelCode: string | null | undefined,
): number[] {
  if (!levelCode) return [];
  const gps = new Set<number>();
  for (const r of concordanceRowsForLevel(rows, "6PC", levelCode)) {
    if (r.pc6GradePay != null) gps.add(r.pc6GradePay);
  }
  return [...gps].sort((a, b) => a - b);
}