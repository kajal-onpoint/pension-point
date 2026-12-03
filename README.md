# Pension Point — Claude Starter Kit

**Pension Point** is a multi-tenant pension management product for Maharashtra municipal corporations, built by onPoint Nexus. Each corporation gets its own branded, separately configured instance on one platform:

- **TMC – Pension Point** (Thane Municipal Corporation) is the first tenant and pilot.
- **KMC – Pension Point** (Kolhapur Municipal Corporation) is the second tenant, used to prove that onboarding a corporation is configuration, not code.
- Later: other municipal corporations, and with the same engine, other Government of Maharashtra departments.

This kit is everything Claude (a Claude Project or Claude Code) needs to understand the product and start building it.

## How to use this kit

### Option A: Claude Code (recommended for building)
1. Create an empty git repository and copy the **contents** of this folder into its root. Keep the folder structure; `CLAUDE.md` must be at the repo root.
2. Open the repo in Claude Code. It reads `CLAUDE.md` automatically, and that file points to the documents in `docs/`.
3. Start with the first prompt in `claude-project/FIRST_PROMPTS.md` (Phase 0: scaffold). Work one story at a time from `docs/12-roadmap-and-backlog.md`.
4. Use the slash commands in `.claude/commands/` (`/plan-story`, `/rule-change`, `/tenant-check`, `/review`).

### Option B: Claude Project (for analysis, documents and planning)
1. Create a Project named **Pension Point**.
2. Paste `claude-project/PROJECT_DESCRIPTION.md` into the project description.
3. Paste `claude-project/PROJECT_INSTRUCTIONS.md` into the custom instructions.
4. Upload the files listed in `claude-project/KNOWLEDGE_FILES.md` as project knowledge.

## What is inside

| Path | What it is |
|---|---|
| `CLAUDE.md` | Standing instructions for Claude Code: product rules, stack, conventions and non-negotiables |
| `claude-project/` | Project description, custom instructions, knowledge file list and first prompts |
| `docs/00`–`15` | Product vision, PRD, domain rules, multi-tenancy, workflow engine, monthly bill, data model, architecture, security, reports, integrations, UX, roadmap, testing, open questions, glossary |
| `docs/reference/` | What we learned from the ZP pension system (Nivrutti Vetan Vahini, built by MahaIT) and from our research team's BRD, PRD and workbook |
| `docs/adr/` | Architecture decision records |
| `seed/` | Example tenant configurations (TMC, KMC), local-body starter setups (`seed/presets/`), the Maharashtra rule baseline, and golden calculation test cases |
| `.claude/commands/` | Reusable Claude Code slash commands |

## Sources this kit was built from
- The onPoint research folder: TMC BRD v0.1, PRD v0.1, AI Implementation v0.1, Calculation Workbook v0.1, plus ZP screenshots and sample reports (pension bill, change statement, MTR-44A, life certificate status, PPO, GPO, CPO, summary report).
- The TMC stakeholder briefing (Oct 2026) and the operator inward form mock-up.
- The clickable TMC prototype: https://claude.ai/artifact/CZwi45iyVcjBD5ZkZCyfmh

> **Important:** Every pension rate, cap, factor and formula in this kit is a *candidate* until TMC/KMC Accounts and Legal confirm it. The product therefore stores all of them as versioned configuration data, never as code constants. See `docs/02-domain-pension-rules.md`.

## Running the code (Phase 0.1 scaffold)

Requires Node 22+, pnpm 10 (`corepack enable`) and Docker (or a local PostgreSQL 16+).

```bash
pnpm install
cp .env.example .env
# Set SEED_DEV_PASSWORD (12+ chars, 3 character classes) and AUTH_MFA_DISABLED=true for local demos.
docker compose up -d          # Postgres 16, Redis, MinIO (console :9001), Mailpit (UI :8025)
pnpm db:migrate               # applies db/migrations/*.sql as app_owner
pnpm db:seed                  # loads baseline, presets, TMC and KMC (--check: validate only)
pnpm dev                      # api :4000/api/v1, web :3000, worker (use pnpm, not npm)
pnpm lint && pnpm typecheck && pnpm test
pnpm build && pnpm test:e2e   # Playwright smoke test against the built web app
```

**Windows without Docker:** PostgreSQL 17 is often already on port 5432. In pgAdmin as user `postgres`, run `infra/postgres/windows-bootstrap.sql`, or set `POSTGRES_SUPERUSER_URL` in `.env` and run `pnpm db:setup`. Redis/MinIO/Mailpit are optional for first login; start Docker when you need them. If `pnpm dev` fails with port in use, run `pnpm dev:stop` then `pnpm dev` again. If you see exit code `3221226505` with no Turbo output, run `pnpm install`, delete the `.turbo` folder, use `pnpm dev` (not `pnpm start dev`), and avoid a second terminal already running dev. Use `pnpm dev:tui` only if you want Turbo’s stream UI and it starts cleanly on your machine.

| Path | What |
|---|---|
| `apps/api` | NestJS API (`GET /api/v1/health`) |
| `apps/web` | Next.js App Router web app |
| `apps/worker` | BullMQ worker; every job must carry `tenantId` |
| `packages/shared` | Zod schemas, enums, tenant helpers |
| `packages/rules-engine` | Pure calculation engine (decimal.js) |
| `packages/workflow-engine` | Pure workflow evaluation |
| `packages/doc-templates` | Document templates and DRAFT watermark |
| `packages/ui` | Shared UI helpers (Indian money and DD/MM/YYYY dates) |
| `db/migrations` | SQL migrations (RLS policies land here from story 0.2) |
| `infra/postgres/init` | Local roles: `app_owner` (migrations) and `app_user` (no BYPASSRLS) |
