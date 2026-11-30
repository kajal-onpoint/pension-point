import { Decimal } from "decimal.js";

/**
 * Rounding modes a rule revision can select via `rounding_rule` (docs/02 §8.3).
 * The engine never picks one itself; the caller passes the revision's value.
 */
export type RoundingRule = "HALF_UP_RUPEE_PER_COMPONENT";

export function roundAmount(value: Decimal.Value, rule: RoundingRule): Decimal {
  switch (rule) {
    case "HALF_UP_RUPEE_PER_COMPONENT":
      return new Decimal(value).toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
    default: {
      const unknown: never = rule;
      throw new Error(`RULE_NOT_CONFIGURED:rounding_rule:${String(unknown)}`);
    }
  }
}
