---
description: Audit code for tenant isolation, config-not-code and privacy violations
argument-hint: <path or module, e.g. apps/api/src/cases>
---
Review **$ARGUMENTS** for Pension Point's multi-tenant and privacy guarantees. Report findings as a table (file:line · issue · severity · fix), then fix the high-severity ones after confirming with me.

Check:
1. Every query on a tenant table runs in the tenant transaction (`TenantTx`) and also filters by tenant in the repository. No raw `tenant_id` comes from the request body or query string.
2. New tables: `tenant_id NOT NULL`, RLS enabled **and forced**, policies with USING and WITH CHECK, and covered by the RLS coverage test.
3. Background jobs carry `tenantId` and set context before any DB access.
4. Object storage keys are prefixed `tenants/{tenantId}/`.
5. Caches are keyed by tenant.
6. No hard-coded designations, stage names, rates, ages, caps or tenant codes (except in seed files and tests).
7. PII: no full Aadhaar; bank and PAN encrypted and masked; nothing sensitive in logs, errors or URLs; unmask is audited.
8. Every state change emits an audit event; returns, rejections and overrides require a reason at the API level.
9. Money uses Decimal (no JS number arithmetic on amounts).
10. User-facing strings go through i18n.
