"use client";

import {
  LIVE_CHECKLIST,
  TENANT_TRANSITIONS,
  tenantAdminInviteRequestSchema,
  transitionNeedsReason,
  type PlatformTenantDetail,
  type PlatformTenantInvite,
  type TenantStatus,
} from "@pp/shared";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DateText,
  DEFAULT_BRANDING,
  Dialog,
  DialogContent,
  Field,
  Input,
  PageHeader,
  Skeleton,
  StatusChip,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  type TenantBranding,
} from "@pp/ui";
import { CheckCircle2, Circle } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  BRANDING_FIELDS,
  BrandingEditor,
  useBrandingIssues,
} from "../../../../../components/platform/branding-editor";
import { InviteLink } from "../../../../../components/platform/invite-link";
import { platformApi, toPlatformLogin } from "../../../../../lib/platform-api";
import { useApiMessage } from "../../../../../lib/platform-messages";
import { TENANT_STATUS_TONE } from "../../../../../lib/platform-status";
import { tenantOrigin } from "../../../../../lib/tenant-host";

const HEX = /^#[0-9A-Fa-f]{6}$/;

function toBranding(raw: Record<string, string>): TenantBranding {
  const out = { ...DEFAULT_BRANDING };
  for (const k of BRANDING_FIELDS) if (HEX.test(raw[k] ?? "")) out[k] = raw[k]!.toUpperCase();
  return out;
}

/** PP-1-1 / PP-1-2: one tenant: overview, lifecycle with the Live checklist, branding, admins. */
export function TenantDetail({ id }: { id: string }) {
  const t = useTranslations("platformConsole");
  const locale = useLocale();
  const [tenant, setTenant] = useState<PlatformTenantDetail | null>(null);
  const [missing, setMissing] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await platformApi<PlatformTenantDetail>(`/tenants/${id}`);
    if (r.status === 401) return toPlatformLogin();
    if (r.ok) setTenant(r.body);
    else setMissing(true);
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const back = (
    <Link href="/platform" className="text-brand-2 underline-offset-4 hover:underline">
      {t("back")}
    </Link>
  );

  if (missing) {
    return (
      <div className="flex flex-col gap-4 p-4 sm:p-6">
        {back}
        <p role="alert">{t("detail.notFound")}</p>
      </div>
    );
  }
  if (!tenant) {
    return (
      <div aria-busy className="flex flex-col gap-4 p-4 sm:p-6">
        <span className="sr-only">{t("loading")}</span>
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const name = locale === "mr" ? tenant.nameMr : tenant.nameEn;
  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6">
      <PageHeader
        eyebrow={back}
        title={name}
        meta={
          <StatusChip tone={TENANT_STATUS_TONE[tenant.status]}>
            {t(`status.${tenant.status}`)}
          </StatusChip>
        }
      />
      {flash ? (
        <p
          role="status"
          className="rounded-md border border-status-ok bg-status-ok/5 p-3 text-status-ok"
        >
          {flash}
        </p>
      ) : null}
      <Tabs defaultValue="overview" className="flex flex-col gap-4">
        <TabsList>
          <TabsTrigger value="overview">{t("detail.overview")}</TabsTrigger>
          <TabsTrigger value="lifecycle">{t("detail.lifecycle")}</TabsTrigger>
          <TabsTrigger value="branding">{t("detail.brandingTab")}</TabsTrigger>
          <TabsTrigger value="admins">{t("detail.adminsTab")}</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">
          <Overview tenant={tenant} />
        </TabsContent>
        <TabsContent value="lifecycle">
          <Lifecycle
            tenant={tenant}
            name={name}
            onMoved={async (s) => {
              setFlash(t("detail.moved", { status: t(`status.${s}`) }));
              await load();
            }}
          />
        </TabsContent>
        <TabsContent value="branding">
          <BrandingTab
            tenant={tenant}
            onSaved={async () => {
              setFlash(t("detail.saved"));
              await load();
            }}
          />
        </TabsContent>
        <TabsContent value="admins">
          <Admins tenant={tenant} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Overview({ tenant }: { tenant: PlatformTenantDetail }) {
  const t = useTranslations("platformConsole.detail");
  const tc = useTranslations("platformConsole");
  const [origin, setOrigin] = useState<string | null>(null);
  useEffect(() => {
    setOrigin(tenantOrigin(tenant.code, window.location.protocol, window.location.host));
  }, [tenant.code]);
  const rows: [string, ReactNode][] = [
    [t("code"), <span className="tabular font-semibold">{tenant.code}</span>],
    [t("type"), tc(`bodyType.${tenant.type}` as "bodyType.OTHER")],
    [t("district"), tenant.district ?? "–"],
    [
      t("preset"),
      tenant.presetVersion ? t("presetVersion", { version: tenant.presetVersion }) : "–",
    ],
    [t("goLive"), tenant.goLiveDate ? <DateText value={tenant.goLiveDate} /> : t("notYet")],
    [
      t("address"),
      origin ? (
        <a href={origin} className="text-brand-2 underline underline-offset-4 break-all">
          {origin.replace(/^https?:\/\//, "")}
        </a>
      ) : (
        t("noAddress")
      ),
    ],
  ];
  return (
    <Card>
      <CardContent className="pt-6">
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map(([k, v]) => (
            <div key={k} className="flex flex-col gap-0.5">
              <dt className="text-sm text-ink-muted">{k}</dt>
              <dd className="text-base">{v}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

function Lifecycle({
  tenant,
  name,
  onMoved,
}: {
  tenant: PlatformTenantDetail;
  name: string;
  onMoved: (s: TenantStatus) => Promise<void>;
}) {
  const t = useTranslations("platformConsole");
  const messageOf = useApiMessage();
  const [target, setTarget] = useState<TenantStatus | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const moves = TENANT_TRANSITIONS[tenant.status];
  const allDone = LIVE_CHECKLIST.every((k) => tenant.liveChecklist[k]);
  const needsReason = target ? transitionNeedsReason(tenant.status, target) : false;

  async function confirm(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!target) return;
    if (needsReason && reason.trim().length < 5) {
      setError(t("errors.reason.required"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = await platformApi(`/tenants/${tenant.id}/status`, {
        method: "POST",
        body: needsReason ? { status: target, reason: reason.trim() } : { status: target },
      });
      if (r.status === 401) return toPlatformLogin();
      if (!r.ok) {
        setError(messageOf(r.body));
        return;
      }
      const moved = target;
      setTarget(null);
      setReason("");
      await onMoved(moved);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>{t("detail.lifecycle")}</CardTitle>
          <p className="text-ink-muted">{t("detail.lifecycleIntro")}</p>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <ol className="flex flex-wrap items-center gap-2" aria-label={t("detail.lifecycle")}>
            {(["SETUP", "UAT", "LIVE"] as const).map((s, i) => (
              <li key={s} className="flex items-center gap-2">
                {i > 0 ? (
                  <span aria-hidden className="text-ink-muted">
                    →
                  </span>
                ) : null}
                <span
                  aria-current={tenant.status === s ? "step" : undefined}
                  className={
                    tenant.status === s
                      ? "rounded-full bg-brand px-3 py-1 font-semibold text-on-brand"
                      : "rounded-full border border-line px-3 py-1 text-ink-muted"
                  }
                >
                  {t(`status.${s}`)}
                </span>
              </li>
            ))}
            {tenant.status === "SUSPENDED" ? (
              <li>
                <StatusChip tone="held">{t("status.SUSPENDED")}</StatusChip>
              </li>
            ) : null}
          </ol>
          <div className="flex flex-wrap gap-2">
            {moves.map((s) => (
              <Button
                key={s}
                variant={s === "SUSPENDED" ? "danger" : s === "LIVE" ? "primary" : "outline"}
                disabled={s === "LIVE" && !allDone}
                onClick={() => {
                  setError(null);
                  setReason("");
                  setTarget(s);
                }}
              >
                {t("detail.moveTo", { status: t(`status.${s}`) })}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("detail.checklist")}</CardTitle>
          <p className="text-ink-muted">{t("detail.checklistIntro")}</p>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col gap-2">
            {LIVE_CHECKLIST.map((k) => {
              const done = Boolean(tenant.liveChecklist[k]);
              return (
                <li key={k} className="flex min-h-11 items-center gap-3">
                  {done ? (
                    <CheckCircle2 aria-hidden className="size-5 shrink-0 text-status-ok" />
                  ) : (
                    <Circle aria-hidden className="size-5 shrink-0 text-ink-muted" />
                  )}
                  <span className="flex-1">{t(`checklist.${k}`)}</span>
                  <StatusChip tone={done ? "approved" : "draft"}>
                    {done ? t("detail.done") : t("detail.pending")}
                  </StatusChip>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>

      <Dialog open={target !== null} onOpenChange={(o) => !o && setTarget(null)}>
        {target ? (
          <DialogContent
            title={t("detail.confirmTitle", { name, status: t(`status.${target}`) })}
            closeLabel={t("detail.cancel")}
            {...(target === "SUSPENDED" ? { description: t("detail.suspendWarning") } : {})}
          >
            <form onSubmit={(e) => void confirm(e)} className="flex flex-col gap-4" noValidate>
              {needsReason ? (
                <Field
                  label={t("detail.reason")}
                  hint={t("detail.reasonHint")}
                  required
                  error={error ?? undefined}
                >
                  <Textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={3}
                    maxLength={500}
                  />
                </Field>
              ) : error ? (
                <p role="alert" className="text-status-bad">
                  {error}
                </p>
              ) : null}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setTarget(null)}>
                  {t("detail.cancel")}
                </Button>
                <Button
                  type="submit"
                  loading={busy}
                  variant={target === "SUSPENDED" ? "danger" : "primary"}
                >
                  {t("detail.confirm")}
                </Button>
              </div>
            </form>
          </DialogContent>
        ) : null}
      </Dialog>
    </div>
  );
}

function BrandingTab({
  tenant,
  onSaved,
}: {
  tenant: PlatformTenantDetail;
  onSaved: () => Promise<void>;
}) {
  const t = useTranslations("platformConsole.detail");
  const messageOf = useApiMessage();
  const [branding, setBranding] = useState<TenantBranding>(() => toBranding(tenant.branding));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const issues = useBrandingIssues(branding);
  const unchanged = BRANDING_FIELDS.every(
    (k) => branding[k].toUpperCase() === toBranding(tenant.branding)[k],
  );

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const r = await platformApi(`/tenants/${tenant.id}/branding`, {
        method: "PUT",
        body: { branding, version: tenant.version },
      });
      if (r.status === 401) return toPlatformLogin();
      if (!r.ok) setError(messageOf(r.body));
      else await onSaved();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("brandingTab")}</CardTitle>
        <p className="text-ink-muted">{t("brandingIntro")}</p>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <BrandingEditor value={branding} onChange={setBranding} idPrefix="edit-brand" />
        {error ? (
          <p role="alert" className="text-status-bad">
            {error}
          </p>
        ) : null}
        <div>
          <Button
            onClick={() => void save()}
            loading={busy}
            disabled={unchanged || Object.keys(issues).length > 0}
          >
            {t("save")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function Admins({ tenant }: { tenant: PlatformTenantDetail }) {
  const t = useTranslations("platformConsole");
  const messageOf = useApiMessage();
  const [invite, setInvite] = useState<PlatformTenantInvite | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const parsed = tenantAdminInviteRequestSchema.safeParse({
      name: String(f.get("name") ?? "").trim(),
      username: String(f.get("username") ?? "").trim(),
      email: String(f.get("email") ?? "").trim(),
    });
    if (!parsed.success) {
      setError(t("errors.validation.failed"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = await platformApi<PlatformTenantInvite>(`/tenants/${tenant.id}/admin-invites`, {
        method: "POST",
        body: parsed.data,
      });
      if (r.status === 401) return toPlatformLogin();
      if (r.ok) {
        setInvite(r.body);
        e.currentTarget?.reset();
      } else setError(messageOf(r.body));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      {invite ? <InviteLink code={tenant.code} invite={invite} /> : null}
      <Card>
        <CardHeader>
          <CardTitle>{t("invite.inviteAnother")}</CardTitle>
          <p className="text-ink-muted">{t("invite.inviteAnotherHint")}</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-4 sm:grid-cols-2">
            <Field label={t("create.adminName")} required>
              <Input name="name" maxLength={120} autoComplete="off" />
            </Field>
            <Field label={t("create.adminUsername")} hint={t("create.adminUsernameHint")} required>
              <Input
                name="username"
                maxLength={64}
                autoCapitalize="none"
                spellCheck={false}
                autoComplete="off"
              />
            </Field>
            <Field label={t("create.adminEmail")} required>
              <Input name="email" type="email" maxLength={254} autoComplete="off" />
            </Field>
            {error ? (
              <p role="alert" className="text-status-bad sm:col-span-2">
                {error}
              </p>
            ) : null}
            <div className="sm:col-span-2">
              <Button type="submit" loading={busy}>
                {t("invite.send")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
