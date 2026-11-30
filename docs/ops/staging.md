# Staging environment

Staging is the hosted `dev` environment from docs/07 §9. It holds **synthetic data only** (CLAUDE.md §7): no real pensioner, employee or bank data, ever.

## Shape

| Piece | Where | Why |
|---|---|---|
| Web (`apps/web`, Next.js) | Vercel, functions in `bom1` (Mumbai) | Native Next.js hosting, preview deploy per PR. Config: `apps/web/vercel.json` |
| API (`apps/api`, NestJS) | Railway service from `infra/docker/api.Dockerfile` | Long-running process with a DB pool and request transactions; serverless cold starts and per-request connections fight the `SET LOCAL app.tenant_id` pattern. Config: `infra/railway/api.json` |
| Worker (`apps/worker`, BullMQ) | Railway service from `infra/docker/worker.Dockerfile` | Always-on queue consumer; later needs Chromium for PDFs. Config: `infra/railway/worker.json` |
| Postgres 16 | Railway Postgres | Plain Postgres where we own the superuser, so we create `app_user` exactly as in local dev. Some managed hosts make console-created roles members of a role that can bypass RLS; this avoids that class of surprise |
| Redis | Railway Redis | BullMQ, on the private network |
| Object storage | Railway Bucket (S3-compatible), or a MinIO service with a volume | Same S3 API as local MinIO |

Everything except the web app sits on one Railway project in one region, on Railway's private network. Only the API gets a public domain.

**Residency.** Railway has no India region, so staging runs in Singapore. That is acceptable only because staging holds synthetic data. UAT and production must run in India (docs/08 §1) and use the same Dockerfiles, so moving them is a hosting change, not a code change.

## Tenant isolation on staging

- Two database credentials exist. The **owner** (`DATABASE_URL`) runs migrations and lives only in the GitHub `staging` environment. The API and worker get only `APP_DATABASE_URL` for `app_user`.
- `pnpm db:roles` creates or updates `app_user` as `NOSUPERUSER NOBYPASSRLS` and then refuses to pass if `app_user` is, or is a member of, any superuser or BYPASSRLS role. `pnpm db:roles --check` runs the check alone. The staging workflow runs it after every migration.
- Never set `DATABASE_URL` on the Railway API or worker services.

## Environment variables

| Variable | Set on | Value |
|---|---|---|
| `API_ORIGIN` | Vercel (web) | Public URL of the Railway API, no trailing slash. The web app proxies `/api/v1/*` to it, so cookies stay first-party |
| `APP_DATABASE_URL` | Railway api, worker | `postgres://app_user:<APP_DB_PASSWORD>@${{Postgres.RAILWAY_PRIVATE_DOMAIN}}:5432/${{Postgres.PGDATABASE}}` |
| `REDIS_URL` | Railway api, worker | `${{Redis.REDIS_URL}}` (Railway reference variable) |
| `S3_ENDPOINT`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_BUCKET` | Railway api, worker | From the bucket's credentials tab |
| `NODE_ENV` | Railway api, worker | `production` |
| `STAGING_DATABASE_URL` | GitHub environment `staging` (secret) | Owner URL from Railway Postgres **public** TCP proxy (`DATABASE_PUBLIC_URL`) |
| `STAGING_APP_DB_PASSWORD` | GitHub environment `staging` (secret) | Random, 32+ characters. Same password used in `APP_DATABASE_URL` |

`PORT` is injected by Railway; the API reads it.

## One-time setup

1. **Railway** (needs an account and a card; Hobby plan is enough for staging):
   1. New project → Deploy from GitHub repo → `praful-900/pention-point`. Name the service `api`. Settings → Config-as-code path: `infra/railway/api.json`. Region: Southeast Asia (Singapore).
   2. Add a second service from the same repo named `worker`, config path `infra/railway/worker.json`.
   3. Add Postgres and Redis from the "+ New" menu. Add a Bucket (or a MinIO service).
   4. Set the variables above on `api` and `worker`. Generate a public domain for `api` only.
2. **GitHub**: Settings → Environments → New `staging`. Add the two secrets above. Then Actions → "Staging database" → Run workflow. It creates `app_user`, applies migrations and runs the RLS guard.
3. **Vercel**: the project builds `apps/web` from `main`. Set `API_ORIGIN` for Production and Preview, redeploy.
4. Check: `https://<web>/api/v1/health` returns `{"status":"ok",...}` through the proxy.

## Deploys

- Merge to `main` → Vercel deploys web; Railway rebuilds the services whose watch paths changed; the "Staging database" workflow migrates if `db/migrations/**` changed.
- Pull requests get a Vercel preview. Previews share the staging API.
