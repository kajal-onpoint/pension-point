# First prompts for Claude Code (copy in order; one per session or PR)

## 1. Orientation (no code)
> Read CLAUDE.md and every file in docs/. Then summarise in under 300 words: the two cycles, the tenancy model, the non-negotiables, and the Phase 0 backlog. List anything contradictory or unclear across the docs, and propose fixes to the docs. Do not write code yet.

## 2. Phase 0.1 — Scaffold
> Implement backlog item 0.1 from docs/12-roadmap-and-backlog.md: the pnpm + Turborepo monorepo with apps/api (NestJS), apps/web (Next.js), apps/worker, and packages/shared, rules-engine, workflow-engine, doc-templates and ui; TypeScript strict, ESLint, Prettier, Vitest, Playwright; docker-compose with Postgres 16, Redis, MinIO and Mailpit; GitHub Actions CI running lint, typecheck and tests. Add the scripts from CLAUDE.md §5. Keep it minimal but runnable. Show me the tree and the commands to run.

## 3. Phase 0.2 — Tenancy + RLS (most important foundation)
> Implement 0.2. Tenant resolution by subdomain with a header fallback; a TenantTx interceptor that opens a transaction and does SET LOCAL app.tenant_id; a migration helper that adds tenant_id plus RLS policies; the app DB role without BYPASSRLS. Write the RLS coverage test and the TMC-vs-KMC isolation test from docs/13 §3 first, then make them pass.

## 4. Phase 0.3–0.5 — Audit, auth, access
> Implement 0.3 (append-only audit), 0.4 (staff auth with argon2id + TOTP MFA + lockout) and 0.5 (roles, permissions, postings with scope, delegation, guards). Create the full permission catalogue in packages/shared/permissions.ts, starting from docs/08 §3. Include e2e tests for permission denial and cross-tenant denial.

## 5. Phase 0.6–0.8 — Shell, platform admin, seeds
> Implement 0.6 (web shell with tenant branding from seed/tenants/*.json, en/mr i18n, DRAFT watermark), 0.7 (seed loader for seed/rules and seed/tenants) and 0.8 (platform admin creates a tenant from a baseline). After seeding I should be able to log in at tmc.localhost and kmc.localhost and see different branding and menus.

## 6. Phase 1A — Engines first
> Implement 1.4 (packages/workflow-engine) and 1.6 (packages/rules-engine) as pure TypeScript with decimal.js. Load seed/calc-golden-cases.json in tests; every case must pass, including the blocked cases. Implement the workflow tests listed in docs/04 §8. No API or UI in this step.

## 7. Then continue story by story
> Next story: <ID from docs/12>. Use /plan-story first, wait for my OK, then implement with tests. Update the status column in docs/12 when done.

## Useful standing prompts
- "Before coding, check this change against CLAUDE.md non-negotiables 1–11 and tell me which ones it touches."
- "Run /tenant-check on the module you just built."
- "This is a rule change: use /rule-change."
