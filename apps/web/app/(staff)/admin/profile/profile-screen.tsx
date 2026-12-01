"use client";

import {
  SIGNATORY_PURPOSES,
  profileUpdateSchema,
  type DesignationView,
  type ProfileDetails,
  type SignatoryView,
  type TenantProfileView,
} from "@pp/shared";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DataTable,
  DateText,
  Dialog,
  DialogContent,
  Field,
  Input,
  PageHeader,
  Select,
  Skeleton,
  StatusChip,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  contrastRatio,
  validateBranding,
  type TenantBranding,
} from "@pp/ui";
import type { ColumnDef } from "@tanstack/react-table";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Notice,
  ReasonDialog,
  useAdmin,
  useBilingual,
  useErrorText,
  useResource,
  useTableLabels,
} from "../admin-kit";

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

export function ProfileScreen({
  initialTab,
}: {
  initialTab: "profile" | "branding" | "signatories";
}) {
  const t = useTranslations();
  const profile = useResource<TenantProfileView>("/config/profile");
  const name = useBilingual();
  const p = profile.data;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        eyebrow={t("admin.eyebrow")}
        title={t("admin.profile.title")}
        meta={p ? <StatusChip tone="manual">{p.tenantCode}</StatusChip> : null}
      />
      {p ? (
        <p className="text-ink-muted">
          {name(p.nameEn, p.nameMr)} · {t(`admin.bodyType.${p.type}`)}
          {p.district ? ` · ${p.district}` : ""}
        </p>
      ) : null}
      <Tabs defaultValue={initialTab}>
        <TabsList>
          <TabsTrigger value="profile">{t("admin.profile.tabProfile")}</TabsTrigger>
          <TabsTrigger value="branding">{t("admin.profile.tabBranding")}</TabsTrigger>
          <TabsTrigger value="signatories">{t("admin.profile.tabSignatories")}</TabsTrigger>
        </TabsList>
        <TabsContent value="profile">
          {p ? <ProfileForm profile={p} onSaved={profile.reload} /> : <Skeleton className="h-96" />}
        </TabsContent>
        <TabsContent value="branding">
          {p ? (
            <BrandingForm profile={p} onSaved={profile.reload} />
          ) : (
            <Skeleton className="h-96" />
          )}
        </TabsContent>
        <TabsContent value="signatories">
          <Signatories />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ---------------------------------------------------------------- profile form

const DETAIL_FIELDS: { key: keyof ProfileDetails; wide?: boolean; mr?: boolean }[] = [
  { key: "addressEn", wide: true },
  { key: "addressMr", wide: true, mr: true },
  { key: "phone" },
  { key: "email" },
  { key: "website" },
  { key: "letterheadLine", wide: true },
  { key: "ddoCode" },
  { key: "treasury" },
  { key: "subTreasury" },
  { key: "headOfAccount" },
  { key: "outwardNoFormat" },
];

function ProfileForm({ profile, onSaved }: { profile: TenantProfileView; onSaved: () => void }) {
  const t = useTranslations();
  const { can, call } = useAdmin();
  const errorText = useErrorText();
  const editable = can("config.profile.edit");
  const [form, setForm] = useState(() => ({
    productNameEn: profile.productNameEn ?? "",
    productNameMr: profile.productNameMr ?? "",
    fyStartMonth: profile.fyStartMonth,
    details: { ...profile.details },
  }));
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    const body = { ...form, version: profile.version };
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      setMsg({
        kind: "error",
        text: parsed.error.issues
          .map((i) => {
            const k = `errors.${i.message}`;
            return `${t(`admin.profile.f.${String(i.path.at(-1))}`)}: ${t.has(k) ? t(k) : i.message}`;
          })
          .join(" "),
      });
      return;
    }
    setBusy(true);
    const r = await call("/config/profile", { method: "PUT", body: parsed.data });
    setBusy(false);
    if (r.ok) {
      setMsg({ kind: "ok", text: t("admin.saved") });
      onSaved();
    } else setMsg({ kind: "error", text: errorText(r.body) });
  }

  const placeholder = (v: string | null | undefined) => Boolean(v && v.includes("["));

  return (
    <form onSubmit={save} className="flex max-w-4xl flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{t("admin.profile.identity")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label={t("admin.profile.f.productNameEn")} required>
            <Input
              value={form.productNameEn}
              disabled={!editable}
              onChange={(e) => setForm({ ...form, productNameEn: e.target.value })}
            />
          </Field>
          <Field label={t("admin.profile.f.productNameMr")}>
            <Input
              lang="mr"
              value={form.productNameMr}
              disabled={!editable}
              onChange={(e) => setForm({ ...form, productNameMr: e.target.value })}
            />
          </Field>
          <Field label={t("admin.profile.f.fyStartMonth")} hint={t("admin.profile.fyHint")}>
            <Select
              value={form.fyStartMonth}
              disabled={!editable}
              onChange={(e) => setForm({ ...form, fyStartMonth: Number(e.target.value) })}
            >
              {MONTHS.map((m) => (
                <option key={m} value={m}>
                  {t(`admin.months.${m}`)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("admin.profile.paymentRoute")} hint={t("admin.profile.paymentRouteHint")}>
            <Input value={t(`admin.paymentRoute.${profile.paymentRoute}`)} disabled readOnly />
          </Field>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("admin.profile.officeDetails")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {DETAIL_FIELDS.map((f) => {
            const v = (form.details[f.key] as string | null | undefined) ?? "";
            return (
              <Field
                key={f.key}
                label={t(`admin.profile.f.${f.key}`)}
                className={f.wide ? "sm:col-span-2" : undefined}
                {...(placeholder(v) ? { hint: t("admin.profile.placeholderHint") } : {})}
              >
                <Input
                  {...(f.mr ? { lang: "mr" } : {})}
                  value={v}
                  disabled={!editable}
                  onChange={(e) =>
                    setForm({ ...form, details: { ...form.details, [f.key]: e.target.value } })
                  }
                />
              </Field>
            );
          })}
        </CardContent>
      </Card>
      {msg ? <Notice kind={msg.kind}>{msg.text}</Notice> : null}
      {editable ? (
        <div>
          <Button type="submit" loading={busy}>
            {t("admin.save")}
          </Button>
        </div>
      ) : null}
    </form>
  );
}

// ---------------------------------------------------------------- branding

const COLOUR_KEYS = ["primary", "secondary", "accent", "accent2", "background"] as const;

function BrandingForm({ profile, onSaved }: { profile: TenantProfileView; onSaved: () => void }) {
  const t = useTranslations();
  const { can, call } = useAdmin();
  const router = useRouter();
  const editable = can("config.profile.edit");
  const [colours, setColours] = useState<TenantBranding>({
    primary: profile.branding.primary,
    secondary: profile.branding.secondary,
    accent: profile.branding.accent,
    accent2: profile.branding.accent2,
    background: profile.branding.background,
  });
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const issues = useMemo(() => validateBranding(colours), [colours]);
  const changed = COLOUR_KEYS.some((k) => colours[k] !== profile.branding[k]);

  return (
    <div className="grid max-w-5xl gap-6 lg:grid-cols-[1fr_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>{t("admin.branding.colours")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {COLOUR_KEYS.map((k) => (
            <Field key={k} label={t(`admin.branding.${k}`)} hint={t(`admin.branding.${k}Hint`)}>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label={t(`admin.branding.${k}`)}
                  value={colours[k]}
                  disabled={!editable}
                  onChange={(e) => setColours({ ...colours, [k]: e.target.value.toUpperCase() })}
                  className="h-11 w-14 cursor-pointer rounded border border-line bg-surface"
                />
                <Input
                  value={colours[k]}
                  disabled={!editable}
                  className="font-mono"
                  onChange={(e) => setColours({ ...colours, [k]: e.target.value })}
                />
              </div>
            </Field>
          ))}
          {issues.length ? (
            <Notice kind="error">
              {issues.map((i) => t(`admin.branding.issue.${i.code}`)).join(" ")}
            </Notice>
          ) : (
            <p className="text-sm text-status-ok">{t("admin.branding.contrastOk")}</p>
          )}
          {msg ? <Notice kind="ok">{msg}</Notice> : null}
          {editable ? (
            <div>
              <Button disabled={!changed || issues.length > 0} onClick={() => setConfirm(true)}>
                {t("admin.save")}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("admin.branding.preview")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className="overflow-hidden rounded-lg border border-line"
            style={{ background: colours.background }}
          >
            <div
              className="flex items-center justify-between px-4 py-3 font-semibold"
              style={{
                background: colours.primary,
                color: contrastRatio(colours.primary, "#FFFFFF") >= 4.5 ? "#FFFFFF" : "#111111",
              }}
            >
              <span>{profile.productNameEn ?? profile.tenantCode}</span>
              <span
                className="rounded-full px-2 py-0.5 text-sm"
                style={{ background: colours.accent, color: "#111111" }}
              >
                {t("common.draftSample")}
              </span>
            </div>
            <div className="flex flex-col gap-3 p-4">
              <div className="rounded-md bg-white p-3 shadow-sm">
                <p className="font-semibold text-ink">{t("admin.branding.sampleCard")}</p>
                <p className="text-sm" style={{ color: colours.secondary }}>
                  {t("admin.branding.sampleLink")}
                </p>
              </div>
              <div className="flex gap-2">
                <span
                  className="rounded-md px-3 py-2 text-sm font-semibold"
                  style={{
                    background: colours.primary,
                    color: contrastRatio(colours.primary, "#FFFFFF") >= 4.5 ? "#FFFFFF" : "#111111",
                  }}
                >
                  {t("admin.branding.sampleButton")}
                </span>
                <span
                  className="rounded-full px-3 py-2 text-sm font-semibold"
                  style={{ background: colours.accent2, color: "#111111" }}
                >
                  3
                </span>
              </div>
            </div>
          </div>
          <p className="mt-3 text-sm text-ink-muted">{t("admin.branding.logoNote")}</p>
        </CardContent>
      </Card>
      <ReasonDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={t("admin.branding.confirmTitle")}
        confirmLabel={t("admin.save")}
        onConfirm={async (reason) => {
          const r = await call("/config/branding", {
            method: "PUT",
            body: { colours, version: profile.brandingVersion, reason },
          });
          if (r.ok) {
            setMsg(t("admin.branding.saved"));
            onSaved();
            router.refresh();
          }
          return r;
        }}
      />
    </div>
  );
}

// ---------------------------------------------------------------- signatories

function Signatories() {
  const t = useTranslations();
  const { can, call } = useAdmin();
  const list = useResource<SignatoryView[]>("/config/signatories");
  const desigs = useResource<DesignationView[]>("/config/designations");
  const labels = useTableLabels(t("admin.signatories.title"));
  const editable = can("config.profile.edit");
  const [adding, setAdding] = useState(false);
  const [ending, setEnding] = useState<SignatoryView | null>(null);
  const [endDate, setEndDate] = useState("");
  const today = new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);

  const columns = useMemo<ColumnDef<SignatoryView, unknown>[]>(
    () => [
      {
        accessorKey: "purpose",
        header: t("admin.signatories.purpose"),
        cell: (c) => t(`admin.signatories.p.${c.getValue<string>()}`),
      },
      { accessorKey: "designationName", header: t("admin.signatories.designation") },
      { accessorKey: "nameEn", header: t("admin.signatories.name") },
      {
        accessorKey: "fromDate",
        header: t("admin.from"),
        cell: (c) => <DateText value={c.getValue<string>()} />,
      },
      {
        accessorKey: "toDate",
        header: t("admin.to"),
        cell: (c) => {
          const v = c.getValue<string | null>();
          return v ? (
            <DateText value={v} />
          ) : (
            <StatusChip tone="approved">{t("admin.current")}</StatusChip>
          );
        },
      },
      {
        id: "actions",
        header: t("admin.actions"),
        enableSorting: false,
        cell: (c) =>
          editable && !c.row.original.toDate ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setEndDate(today);
                setEnding(c.row.original);
              }}
            >
              {t("admin.end")}
            </Button>
          ) : null,
      },
    ],
    [t, editable, today],
  );

  return (
    <div className="flex flex-col gap-3">
      <p className="max-w-3xl text-ink-muted">{t("admin.signatories.intro")}</p>
      <DataTable
        columns={columns}
        data={list.data ?? []}
        getRowId={(r) => r.id}
        labels={labels}
        columnChooser={false}
        toolbar={
          editable ? (
            <Button onClick={() => setAdding(true)}>{t("admin.signatories.add")}</Button>
          ) : undefined
        }
      />
      <AddSignatory
        open={adding}
        onOpenChange={setAdding}
        designations={desigs.data ?? []}
        onSaved={list.reload}
      />
      <ReasonDialog
        open={ending !== null}
        onOpenChange={(o) => !o && setEnding(null)}
        title={t("admin.signatories.endTitle")}
        confirmLabel={t("admin.end")}
        extra={
          <Field label={t("admin.lastDay")} required>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </Field>
        }
        onConfirm={async (reason) => {
          const r = await call(`/config/signatories/${ending!.id}/end`, {
            method: "POST",
            body: { toDate: endDate, reason },
          });
          if (r.ok) void list.reload();
          return r;
        }}
      />
    </div>
  );
}

function AddSignatory({
  open,
  onOpenChange,
  designations,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  designations: DesignationView[];
  onSaved: () => void;
}) {
  const t = useTranslations();
  const { call } = useAdmin();
  const errorText = useErrorText();
  const name = useBilingual();
  const blank = { purpose: "PPO", designationId: "", nameEn: "", nameMr: "", fromDate: "" };
  const [f, setF] = useState(blank);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      setF(blank);
      setErr(null);
    }
  }, [open]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await call("/config/signatories", {
      method: "POST",
      body: { ...f, nameMr: f.nameMr || null },
    });
    setBusy(false);
    if (r.ok) {
      onOpenChange(false);
      onSaved();
    } else setErr(errorText(r.body));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={t("admin.signatories.add")} closeLabel={t("common.close")}>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Field label={t("admin.signatories.purpose")} required>
            <Select value={f.purpose} onChange={(e) => setF({ ...f, purpose: e.target.value })}>
              {SIGNATORY_PURPOSES.map((p) => (
                <option key={p} value={p}>
                  {t(`admin.signatories.p.${p}`)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("admin.signatories.designation")} required>
            <Select
              value={f.designationId}
              onChange={(e) => setF({ ...f, designationId: e.target.value })}
            >
              <option value="">{t("admin.choose")}</option>
              {designations
                .filter((d) => d.active)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {name(d.nameEn, d.nameMr)}
                  </option>
                ))}
            </Select>
          </Field>
          <Field label={t("admin.signatories.nameEn")} required>
            <Input value={f.nameEn} onChange={(e) => setF({ ...f, nameEn: e.target.value })} />
          </Field>
          <Field label={t("admin.signatories.nameMr")}>
            <Input
              lang="mr"
              value={f.nameMr}
              onChange={(e) => setF({ ...f, nameMr: e.target.value })}
            />
          </Field>
          <Field label={t("admin.from")} required>
            <Input
              type="date"
              value={f.fromDate}
              onChange={(e) => setF({ ...f, fromDate: e.target.value })}
            />
          </Field>
          {err ? <Notice kind="error">{err}</Notice> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              {t("admin.cancel")}
            </Button>
            <Button type="submit" loading={busy}>
              {t("admin.add")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
