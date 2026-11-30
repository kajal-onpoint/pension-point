# 14 — Open Questions and Decision Log

Claude: when you hit an unknown, add it here (next ID) and build it as configurable with a placeholder. Never guess a statutory value.

## A. Decisions taken
| ID | Decision | Date | By |
|---|---|---|---|
| D-01 | Product name "Pension Point"; tenant branding "<CODE> – Pension Point" (TMC, KMC first) | 30 Nov 2026 | Product Owner |
| D-02 | Multi-tenant shared schema with Postgres RLS; dedicated deployment possible for a tenant that needs it | 30 Nov 2026 | Product |
| D-03 | onPoint acts as admin for all tenants initially; tenant-admin permissions still exist in product | 30 Nov 2026 | Product Owner |
| D-04 | No AI in v1 (Phases 1–3). AI only assistive, Phase 4, under the governance doc | 17 Nov 2026 | Product Owner |
| D-05 | Life certificate provider integration is mock in v1 | 17 Nov 2026 | Product Owner |
| D-06 | Monthly bill cycle (roll → change statement → bill → treasury → reconcile) is in scope for v1, with "changes vs last month" at every stage | 17 Nov 2026 | Product Owner |
| D-07 | Treasury hand-off manual/file in v1; future direct credit by treasury to pensioners via integration | 17 Nov 2026 | Product Owner |
| D-08 | All rule values are configuration (rules-as-data), resolved by statutory event date | 29 Nov 2026 | Research team BRD/PRD |
| D-09 | Tech stack per ADR-001 | 30 Nov 2026 | Product Owner |
| D-10 | onPoint staff act inside a tenant only through time-boxed support sessions (PP-1-4). The seeded `*.admin` tenant users exist for local dev only | 30 Nov 2026 | Product Owner |
| D-11 | Workflow conditions are JSONLogic, not string expressions | 30 Nov 2026 | Product Owner |
| D-12 | A PPO is its own entity; beneficiaries (original pensioner, then family pensioner) are pensioner records under it | 30 Nov 2026 | Product Owner |
| D-13 | One rule revision per GR; DR is one rate per revision; table rules are replaced whole | 30 Nov 2026 | Product Owner |
| D-14 | Scope is Maharashtra only. One baseline (`maharashtra-mcs-1982`); configurability means across Maharashtra local bodies (corporations, councils, nagar panchayats, zilla parishads), never other states | 30 Nov 2026 | Product Owner |
| D-15 | English is the default language; Marathi is fully supported and selectable to show multilingual capability | 30 Nov 2026 | Product Owner |
| D-16 | Use the existing Railway account as the single environment until the app is complete; no staging/production split for now | 30 Nov 2026 | Product Owner |
| D-14 | Staging (`dev`, synthetic data only) runs web on Vercel and API, worker, Postgres 16, Redis and S3-compatible storage on Railway (Singapore). UAT and prod stay India-hosted, built from the same `infra/docker/*.Dockerfile` (docs/ops/staging.md) | 30 Nov 2026 | Proposed, awaiting Product Owner |

## B. Open questions — to confirm with each corporation (TMC first)
| ID | Question | Area | Owner | Blocks |
|---|---|---|---|---|
| Q-01 | Exact approval chain and delegation of powers (designations, thresholds for AMC sanction, final authority) | Workflow | TMC GAD/Accounts | 1.5 config |
| Q-02 | Does TMC follow MCS Pension Rules 1982 as-is? List of local General Body resolutions | Rules | TMC Legal/Accounts | 1.7 activation |
| Q-03 | Pensionable pay basis: average of 10 months, last pay, or higher of the two | Rules | Accounts | calc activation |
| Q-04 | Gratuity monetary ceiling, emoluments basis (basic vs basic+DA), death gratuity slabs | Rules | Accounts | calc activation |
| Q-05 | Commutation factor table in force (GR) and age basis | Rules | Accounts | CVP calc |
| Q-06 | Additional pension slabs at 85/90/95/100 (only 80 → 20% observed) and effective-month rule | Rules | Accounts | roll |
| Q-07 | Family pension: enhanced period rule (7 years / age 65 observed in ZP), eligibility order, minimum family pension | Rules | Accounts | family calc |
| Q-08 | Minimum pension (7,500 observed in ZP) and DR GR history needed for arrears | Rules | Accounts | roll |
| Q-09 | Part-month rule for commencement and death; overpayment recovery practice | Rules | Accounts | roll |
| Q-10 | Recovery cap as % of pension, if any | Rules | Accounts | adjustments |
| Q-11 | Is TMC's monthly bill presented to the Government Treasury (as stated) or paid from TMC's own fund via its bank? Bill format, head of account, DDO code | Monthly | CAFO | 2.7 |
| Q-12 | Lump sums (gratuity, commutation) through the monthly bill or a separate bill? | Monthly | CAFO | 2.2 |
| Q-13 | Bank/CPPC used today; payment file format; response file format | Monthly | Disbursing Cell | 2.7–2.9 |
| Q-14 | LC cycle month, grace period, exemptions; current LC channels | LC | Disbursing Cell | 2.10 |
| Q-15 | Number formats (case, PPO, GPO, CPO, bill, outward no.) | Config | Accounts | 1.3 |
| Q-16 | Official letterhead, Marathi wording for PPO/GPO/CPO, signatory designations, DSC availability | Documents | TMC | 1.13 go-live |
| Q-17 | Does the PPO office copy need the month-wise payment acknowledgement grid? | Documents | Accounts | 1.13 |
| Q-18 | HRMS/payroll system in use; can we get an export of employees and last pay? | Data | TMC IT | 1.8 |
| Q-19 | Legacy pensioner data source and quality (Excel? software?); number of pensioners and family pensioners | Migration | Disbursing Cell | 2.1 |
| Q-20 | Hosting policy: cloud (MeitY-empanelled) vs state data centre vs TMC on-prem | Infra | TMC IT | deployment |
| Q-21 | NPS/RNPS employees: anything the system must do in v1 beyond recording? | Scope | TMC | — |
| Q-22 | Superannuation ages by group; birthday-on-the-1st rule | Rules | GAD | calc |
| Q-23 | Income tax: who computes TDS today; Form 16 issuer | Tax | Accounts | 2.4 |
| Q-24 | Data retention period for pension files and audit logs | Compliance | TMC | — |
| Q-25 | In ZP's first bill for a new pensioner (golden row RL-05), the commutation lump sum is paid but CVP1 is not deducted that month. When does the reduced pension start relative to the lump-sum payment: the payment month or the month after? | Rules | Accounts | 2.2 |
| Q-26 | Amount in words in Marathi on orders and bills: exact wording conventions (e.g. "रुपये … फक्त", paise wording). `amountInWords` is English-only until confirmed | Documents | TMC Accounts | 1.13 |
| Q-27 | Which local-body types come after TMC and KMC (councils, nagar panchayats, zilla parishads), and any named prospects? Decides when the ZP treasury preset is built | Scope | Product Owner | ADR-005 presets |
| Q-28 | Does TMC adopt DR and pay commission GRs from the state's effective date or from a later General Body date? Does TMC issue the PPO itself, or does Local Fund Audit or a chief auditor authorise it? | Rules / Workflow | TMC Accounts | GR adoption |
| Q-29 | How many staff have service in state government or another local body, and is the other body billed for its share? Do municipal teachers carry a state share of pension liability? | Rules | TMC Accounts | liability shares |
| Q-30 | How are missing-employee cases handled today (waiting period, indemnity bond), and how many are open? | Rules | TMC Accounts | MISSING category |
| Q-31 | What interest is paid on delayed gratuity or pension, from when, and on whose order? | Rules | TMC Accounts | delay interest |
| Q-32 | How are departmental or judicial proceedings reflected today: provisional pension, gratuity withheld, pension cut? | Rules | TMC GAD/Accounts | proceedings |
| Q-33 | If an employee dies after applying to commute but before commutation becomes absolute, what does TMC do? | Rules | TMC Accounts | commutation |
| Q-34 | How is regularised temporary or daily-wage service counted for qualifying service? | Rules | TMC GAD | QS |
| Q-35 | For the 7th pay commission revision of existing pensioners, was a multiplier or a concordance table used, and is the working sheet available? | Rules | TMC Accounts | bulk revision |

## C. Risks
| Risk | Mitigation |
|---|---|
| Statutory rules wrong or unconfirmed | Rules-as-data, maker-checker, golden tests, parallel run before go-live |
| Each corporation demands custom features | Push to configuration; keep a "tenant extension" backlog; refuse forks |
| Legacy data quality | Import validation reports, data-cleansing sprint, parallel run |
| Treasury/bank integration delays | Manual/file mode first; adapter interface stable |
| Marathi rendering in PDFs | Font embedding tests early (Phase 1A) |
| Security review blocks go-live | ASVS L2 from day 1, VAPT scheduled before each go-live |
