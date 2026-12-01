import { describe, expect, it } from "vitest";
import { engineInput, summarise } from "./case-calc";
import { caseStatusOf } from "./cases.service";

const base = {
  category: "SUPERANNUATION",
  date_of_birth: "1968-05-15",
  date_of_joining: "1994-06-01",
  event_date: "2026-05-31",
  pay: { last_pay: "60000", monthly_pay: null },
  service: {},
  commutation_pct: "0.4000",
  commutation_payment_date: "2026-08-10",
  family: {},
};

describe("engineInput", () => {
  it("uses last pay for all ten months when no history is given, and adds commutation", () => {
    const i = engineInput(base);
    expect(i.pay?.monthly_pay).toHaveLength(10);
    expect(i.service?.date_of_retirement).toBe("2026-05-31");
    expect(i.commutation?.requested_pct).toBe("0.4000");
    expect(i.death).toBeUndefined();
  });
  it("builds a family pension input instead of commutation", () => {
    const i = engineInput({
      ...base,
      category: "FAMILY",
      family: { death_type: "IN_SERVICE", date_of_death: "2026-05-31" },
    });
    expect(i.death?.death_type).toBe("IN_SERVICE");
    expect(i.commutation).toBeUndefined();
  });
});

describe("summarise", () => {
  it("keeps amounts as strings and reports a gratuity-only case as no pension", () => {
    expect(
      summarise({
        pension: { basic_pension: "30000", eligible: true },
        gratuity: { gratuity: "960000" },
      }).basic_pension,
    ).toBe("30000");
    expect(summarise({ pension: { basic_pension: "0", eligible: false } }).basic_pension).toBe("0");
    expect(
      summarise({
        family_pension: {
          enhanced_fp: "22600",
          ordinary_fp: "13560",
          enhanced_until: "2036-10-12",
        },
      }).enhanced_until,
    ).toBe("2036-10-12");
  });
});

describe("caseStatusOf", () => {
  const s = { status: "IN_PROGRESS", lastAdvance: null } as never;
  it("maps workflow state to the user-facing case status", () => {
    expect(caseStatusOf(s, {})).toBe("DRAFT");
    expect(
      caseStatusOf({ ...(s as object), lastAdvance: { userId: "u", stageKey: "A" } } as never, {}),
    ).toBe("UNDER_REVIEW");
    expect(
      caseStatusOf({ ...(s as object), lastAdvance: { userId: "u", stageKey: "A" } } as never, {
        ppo_no: "X",
      }),
    ).toBe("AUTHORIZED");
    expect(caseStatusOf({ status: "APPROVED" } as never, {})).toBe("PENSION_ACTIVE");
    expect(caseStatusOf({ status: "RETURNED" } as never, {})).toBe("RETURNED");
  });
});
