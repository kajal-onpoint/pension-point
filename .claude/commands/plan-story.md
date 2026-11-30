---
description: Plan a backlog story before coding (files, schema, API, UI, tests, risks)
argument-hint: <story id, e.g. 1.10 or PP-4-3>
---
Plan story **$ARGUMENTS** for Pension Point. Do not write code yet.

1. Find the story in `docs/12-roadmap-and-backlog.md` and its PRD entries in `docs/01-prd.md`. Quote the acceptance criteria.
2. Read the related docs (domain, tenancy, workflow, monthly cycle, data model) and list which sections apply.
3. Produce the plan:
   - **Scope:** in / out.
   - **Data:** new or changed tables and columns (with tenant_id, RLS, constraints) and the migration name.
   - **API:** endpoints, permissions, DTOs (Zod), audit events.
   - **Engines:** any rules-engine or workflow-engine change, and which golden cases cover it.
   - **UI:** screens and components, i18n keys (en/mr).
   - **Config impact:** what a Tenant Admin can configure; the defaults in the seeds for TMC and KMC.
   - **Tests:** unit, API (including permission-denied and cross-tenant-denied), e2e.
   - **Non-negotiables touched** (CLAUDE.md §2) and how each is satisfied.
   - **Open questions:** add new ones to `docs/14` with the next Q-id.
4. Estimate the size (S/M/L) and propose the commit sequence. Wait for approval.
