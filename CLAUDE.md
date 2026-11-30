# CLAUDE.md — Pension Point

You are building **Pension Point**, a multi-tenant pension management platform for Maharashtra local bodies (municipal corporations first; councils, nagar panchayats and zilla parishads later; Maharashtra only, D-14), built by onPoint Nexus. One codebase and one deployment serve many corporations ("tenants"). Each tenant has its own branding, departments, users, approval workflows, pension rule overrides, document templates and data. TMC (Thane) is tenant #1 and KMC (Kolhapur) is tenant #2.

Read this file fully before any task. For details, read the doc that matches the task (map at the bottom). When a doc and this file disagree, this file wins; flag the conflict.

---

## 1. What the product does (one paragraph)
Pension Point digitises two cycles. **(1) The pension case cycle:** a clerk opens a case for a retiring or deceased employee, enters or imports service, pay, family, bank and recovery data, and runs a deterministic calculation. The case moves through the tenant's configured approval chain. On final authorization the system issues the PPO, GPO and CPO orders and the employee becomes a pensioner. **(2) The monthly pension cycle:** every month the Pension Disbursing Cell prepares the pension roll for all pensioners, including arrears, pending amounts, recoveries, income tax, additional pension at age 80+, commutation restoration and life-certificate holds. Each change from last month is shown and verified. One consolidated bill is generated and signed, then sent to the treasury or bank. Payments are reconciled and the month is locked. Pensioners use a mobile app to track cases, view slips, give life certificates and raise requests.

## 2. Non-negotiables (never violate; ask if a task seems to require it)
1. **Tenant isolation.** Every tenant-owned table has `tenant_id NOT NULL`. Every query runs inside a request-scoped transaction that sets `app.tenant_id`, and Postgres Row-Level Security enforces it. Never query tenant data without tenant context. Never pass `tenant_id` from the client body; derive it from the authenticated session or subdomain. Only the platform-admin module may cross tenants, and every cross-tenant read is audited.
2. **Rules are data, not code.** No pension rate, cap, factor, age, threshold, DR percentage, rounding rule or commutation table may appear as a constant in application code. They live in effective-dated, versioned `rule_revisions`, resolved by the **statutory event date** (date of retirement or death, or the payment month for monthly items), never by the data-entry date. An active revision that has been used is never edited; a change creates a new revision through maker-checker approval.
3. **Deterministic, reproducible money.** Calculations live in the pure `packages/rules-engine`, which has no I/O, no clock and no randomness. Use `decimal.js`, never JS floats, for money. Store amounts as `numeric(14,2)`. The calculation output includes line-by-line steps: input, parameter, revision ID, formula text and result. Rounding follows the active revision; the observed default is half-up to the nearest rupee.
4. **Immutability after approval.** Authorized calculations, issued orders (PPO, GPO, CPO), monthly roll snapshots and locked bills are immutable. Corrections go through a controlled reopen, revision or supplementary transaction that references the original.
5. **Workflows are configuration.** The approval chain, stage order, roles and designations, conditional stages, checklists, SLAs and allowed actions come from the tenant's published workflow definition. Do not hard-code "HOD then AMC then Audit then CAFO" anywhere except seed data.
6. **Audit everything.** Every create, update, approve, return, reject, override, rule change, config publish, document issue, payment status change, sensitive view (full bank account, Aadhaar reference) and login goes to the append-only `audit_events` table, recording actor, tenant, entity, before/after diff, reason, IP and user agent.
7. **Returns, rejections and overrides need a written reason.** Enforce this in the API, not just the UI.
8. **Privacy by default.** Never store a full Aadhaar number. Store only the last 4 digits plus an optional vault token. Mask bank accounts (••1234) everywhere except where a permission explicitly allows unmasking, and audit every unmask. No PII in logs, error messages, analytics or URLs. Do not collect religion, caste or similar fields unless a tenant rule explicitly requires them.
9. **No AI in the decision path.** Phase 1–3 ship with no AI features. When OCR assistance arrives (Phase 4), it may only *suggest* values that a human confirms. It never calculates, approves or overwrites data.
10. **Bilingual.** All user-facing strings go through i18n (`en`, `mr`). English is the default language for every tenant and the app; Marathi is fully supported and selectable, to show the multilingual capability (D-15). Official documents support Marathi and English. Dates are displayed as DD/MM/YYYY. Amounts appear in figures and in words (Indian numbering: lakh, crore).
11. **The prototype banner rule.** Until a tenant signs off, generated documents carry a "DRAFT / SAMPLE" watermark and placeholder signatories.

## 3. Tech stack (see `docs/adr/ADR-001-stack.md`)
- **Monorepo:** pnpm workspaces + Turborepo, TypeScript strict everywhere.
- **API:** NestJS (`apps/api`), PostgreSQL 16, Drizzle ORM plus SQL migrations, Postgres RLS, Redis + BullMQ for jobs, Zod for validation (shared with the frontend), OpenAPI generated from controllers.
- **Web:** Next.js App Router (`apps/web`). It hosts three surfaces on route groups: `(platform)` for onPoint super-admin, `(admin)` for tenant admin configuration, and `(staff)` for case and monthly work. Uses Tailwind, shadcn/ui, TanStack Query and next-intl. The tenant is resolved from the subdomain (`tmc.pensionpoint.in`, `kmc.pensionpoint.in`).
- **Mobile:** Expo React Native (`apps/mobile`), pensioner and retiring-employee app (Phase 2).
- **Pure packages:** `packages/rules-engine` (calculations), `packages/workflow-engine` (state machine evaluated from config), `packages/shared` (Zod schemas, types, enums, i18n keys), `packages/doc-templates` (Handlebars HTML templates, rendered to PDF by a Playwright/Chromium worker, with embedded Noto Sans Devanagari).
- **Storage:** S3-compatible object store (MinIO locally), with per-tenant key prefixes and server-side encryption.
- **Auth:** staff use username + password (argon2id) plus TOTP MFA for approvers and admins. Pensioners use mobile OTP. Sessions are short-lived JWT access tokens plus a rotating refresh token: in httpOnly cookies on the web, and in secure device storage (bearer token) in the mobile app. Authorization is RBAC plus scope (department or ward) plus workflow-stage checks.
- **Local dev:** `docker compose up` (Postgres, Redis, MinIO, Mailpit). Deployment target is cloud-agnostic containers (MeitY-empanelled cloud or a state data centre), with data residency in India.

## 4. Repository layout
```
apps/
  api/            NestJS modules (canonical list in docs/07 §2): tenancy, platform, auth, access,
                  config, rules, employees, pensioners, cases, calc, workflow, documents, roll,
                  adjustments, bills, treasury, lifecert, requests, reports, notifications,
                  imports, audit
  web/            Next.js: (platform) (admin) (staff) route groups
  mobile/         Expo app (Phase 2)
  worker/         BullMQ processors: pdf, imports, roll-generation, notifications, lc-sync
packages/
  rules-engine/   pure calculation functions + golden tests
  workflow-engine/pure workflow evaluation + tests
  shared/         zod schemas, enums, types, i18n keys
  doc-templates/  PPO/GPO/CPO/summary/bill/change-statement templates (en, mr)
  ui/             shared React components (tables, money, date, status chips)
db/migrations/    SQL migrations (RLS policies live here)
seed/             tenants/*.json, rules/*.json, calc-golden-cases.json
docs/             product documentation (this kit)
```

## 5. Commands (create these in Phase 0)
- `pnpm dev`: run api, web and worker.
- `pnpm test`: unit tests (Vitest). `pnpm test:e2e`: Playwright.
- `pnpm db:migrate`, `pnpm db:seed` (loads `seed/tenants/tmc.json` and `kmc.json`).
- `pnpm lint`, `pnpm typecheck`. CI fails on lint, type or test errors.

## 6. How to work on a task
1. Identify the story ID in `docs/12-roadmap-and-backlog.md`, then read its acceptance criteria and the related docs.
2. For anything non-trivial, write a short plan first (files, schema changes, API, tests). Use `/plan-story`.
3. Write or extend tests first for rules-engine, workflow-engine and tenancy code.
4. Implement in small commits. Keep modules cohesive; no cross-module DB access. Call the owning module's service instead.
5. Run `pnpm lint && pnpm typecheck && pnpm test` before declaring done.
6. Update docs when behaviour changes (PRD story status, data model, open questions).
7. If a business rule is unclear, **do not guess**. Add it to `docs/14-open-questions-and-decisions.md`, implement it as configurable with a clearly marked placeholder, and tell the user.

## 7. Coding conventions
- IDs are UUID v7. Human-facing numbers (case no., PPO, GPO, CPO, bill no.) come from per-tenant configurable number series. Never reuse a number.
- Every tenant table has `tenant_id`, `created_at`, `created_by`, `updated_at`, `updated_by`, and `version` for optimistic locking.
- Soft delete is only for master data. Financial and workflow records are never deleted.
- Enumerations live in `packages/shared/enums.ts` and are mirrored as Postgres enums or check constraints.
- API: REST under `/api/v1`, plural nouns, Zod-validated DTOs. Errors use `{code, message, details}` and messages are i18n keys.
- Money in the UI uses the `<Money>` component (₹, Indian grouping). Dates use the `<DateText>` component (DD/MM/YYYY).
- Accessibility: WCAG 2.1 AA, keyboard-navigable tables and forms, 16px minimum body text, 44px touch targets.
- Never put real pensioner data in seeds, tests, fixtures or screenshots. Use synthetic names.

## 8. Domain quick facts (details in docs/02)
- Governing rules: Maharashtra Civil Services (Pension) Rules 1982 and (Commutation of Pension) Rules 1984, as adopted by each corporation, possibly with local resolutions. NPS and RNPS employees are recorded but not calculated in v1.
- Pension types: superannuation, retiring/voluntary, invalid, compensation, compassionate, family (ordinary/enhanced), and provisional pension.
- Monthly pay components (observed in the ZP pension bill): basic pension; additional pension at age 80, 85, 90, 95 and 100; DR (on uncommuted basic plus additional pension); pension arrears; DA arrears; other arrears; commutation lump sum; gratuity lump sum; CVP1, CVP2 and CVP3 deductions; income tax; recoveries 1–3; allowance recovery; deduction recovery; other recovery; net.
- Key documents: PPO (Pension Payment Order, office copy and pensioner copy), GPO (Gratuity Payment Order), CPO (Commutation Payment Order), Summary/Calculation sheet, Change Statement (component-wise vs last month), consolidated monthly bill (treasury format configurable; the ZP reference is MTR-44A).

## 9. Doc map
| Task about… | Read |
|---|---|
| Why / scope / personas | docs/00-product-vision.md, docs/01-prd.md |
| Pension rules & formulas | docs/02-domain-pension-rules.md, seed/rules/, seed/calc-golden-cases.json |
| Tenants, admin config | docs/03-multi-tenancy-and-configuration.md, seed/tenants/ |
| Approval flows | docs/04-workflow-engine.md |
| Monthly roll / bill / treasury | docs/05-monthly-pension-cycle.md |
| Tables | docs/06-data-model.md |
| Architecture | docs/07-architecture.md, docs/adr/ |
| Security, privacy, audit | docs/08-security-privacy-audit.md |
| Orders, reports | docs/09-reports-and-documents.md |
| External systems | docs/10-integrations.md |
| UI | docs/11-ux-guidelines.md |
| What to build next | docs/12-roadmap-and-backlog.md |
| Tests | docs/13-testing-strategy.md |
| Unknowns | docs/14-open-questions-and-decisions.md |
| Terms (EN/MR) | docs/15-glossary.md |
| How the existing ZP system works | docs/reference/zp-system-observations.md |
