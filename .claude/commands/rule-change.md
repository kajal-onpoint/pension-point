---
description: Add or change a pension rule parameter or rate table safely (rules-as-data)
argument-hint: <rule key and change, e.g. "dr 62% from 2026-07-01 GR xyz">
---
Rule change request: **$ARGUMENTS**

Follow ADR-003 and `docs/02-domain-pension-rules.md`:
1. Identify the `rule_key` or rate table. If it doesn't exist, propose the key, value schema, status and where the engine reads it.
2. Never edit an ACTIVE or used revision. Create a new revision with `gr_ref`, `gr_date`, `effective_from` and `effective_to`, closing the previous revision's `effective_to` the day before. Check for overlap.
3. If it is a baseline change, update `seed/rules/maharashtra-mcs-1982.v0.json` (bump the version) and note that tenants must adopt it. If it is a tenant override, update `seed/tenants/<code>.json` → `rule_overrides`.
4. Add or extend golden cases in `seed/calc-golden-cases.json` covering before and after the effective date and the boundary day. Do not change existing expected values.
5. If the change is retrospective (e.g. a DR GR), describe the arrears effect in the monthly roll (docs/05 §2) and add a roll-line golden case.
6. Update the status in docs/02 (CANDIDATE → CONFIRMED with the source) and close or add the Q-items in docs/14.
7. Run the rules-engine tests and report.
