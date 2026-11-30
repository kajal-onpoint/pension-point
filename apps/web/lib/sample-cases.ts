import type { StatusTone } from "@pp/ui";

/** Synthetic rows for the shell preview. Replaced by the cases API in Phase 1A. */
export interface SampleCase {
  id: string;
  caseNo: string;
  employee: string;
  category: "superannuation" | "family" | "voluntary";
  status: {
    tone: StatusTone;
    key: "withStage" | "overdue" | "returned" | "authorized" | "held";
    stage?: string;
  };
  /** Index of the current stage in SAMPLE_STAGES. */
  stageIndex: number;
  retirementDate: string;
  pension: string;
  avgEmoluments: string;
  daysInStage: number;
}

/**
 * Sample calculation step, shaped like rules-engine output (input, parameter, revision,
 * formula text, result). Real steps come from packages/rules-engine; nothing here is a rule.
 */
export const SAMPLE_STEP = { formula: "50% × average emoluments", revision: "SAMPLE-REV-01" };

export const SAMPLE_STAGES = ["clerk", "hod", "audit", "cafo"] as const;

export const SAMPLE_CASES: SampleCase[] = [
  {
    id: "1",
    caseNo: "PP/2026/0142",
    employee: "Sunita R. Kale",
    category: "superannuation",
    status: { tone: "in-progress", key: "withStage", stage: "hod" },
    stageIndex: 1,
    retirementDate: "2026-10-31",
    pension: "28400.00",
    avgEmoluments: "56800.00",
    daysInStage: 3,
  },
  {
    id: "2",
    caseNo: "PP/2026/0139",
    employee: "Mahesh D. Joshi",
    category: "family",
    status: { tone: "overdue", key: "overdue" },
    stageIndex: 2,
    retirementDate: "2026-08-14",
    pension: "14950.00",
    avgEmoluments: "49830.00",
    daysInStage: 19,
  },
  {
    id: "3",
    caseNo: "PP/2026/0137",
    employee: "Anil V. More",
    category: "superannuation",
    status: { tone: "returned", key: "returned" },
    stageIndex: 0,
    retirementDate: "2026-09-30",
    pension: "31275.00",
    avgEmoluments: "62550.00",
    daysInStage: 2,
  },
  {
    id: "4",
    caseNo: "PP/2026/0131",
    employee: "Rekha S. Pawar",
    category: "voluntary",
    status: { tone: "in-progress", key: "withStage", stage: "audit" },
    stageIndex: 2,
    retirementDate: "2026-07-31",
    pension: "22110.00",
    avgEmoluments: "44220.00",
    daysInStage: 5,
  },
  {
    id: "5",
    caseNo: "PP/2026/0128",
    employee: "Vijay K. Shinde",
    category: "superannuation",
    status: { tone: "approved", key: "authorized" },
    stageIndex: 4,
    retirementDate: "2026-06-30",
    pension: "40600.00",
    avgEmoluments: "81200.00",
    daysInStage: 0,
  },
  {
    id: "6",
    caseNo: "PP/2026/0120",
    employee: "Lata P. Gaikwad",
    category: "family",
    status: { tone: "held", key: "held" },
    stageIndex: 3,
    retirementDate: "2026-05-31",
    pension: "12300.00",
    avgEmoluments: "41000.00",
    daysInStage: 8,
  },
];
