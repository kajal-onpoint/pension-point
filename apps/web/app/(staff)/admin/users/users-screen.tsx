"use client";

import type {
  DepartmentView,
  DesignationView,
  InviteCreated,
  OfficeView,
  UserPostingView,
  UserView,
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
  StatusChip,
  type StatusTone,
} from "@pp/ui";
import type { ColumnDef } from "@tanstack/react-table";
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

interface RoleRow {
  code: string;
  name_en: string;
  active: boolean;
}

const STATUS_TONE: Record<UserView["status"], StatusTone> = {
  ACTIVE: "approved",
  INVITED: "in-progress",
  DISABLED: "held",
};

const istToday = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);

export function UsersScreen() {
  const t = useTranslations();
  const { can, call } = useAdmin();
  const users = useResource<UserView[]>("/users");
  const desigs = useResource<DesignationView[]>("/config/designations");
  const depts = useResource<DepartmentView[]>("/config/departments");
  const offices = useResource<OfficeView[]>("/config/offices");
  const roles = useResource<RoleRow[]>("/roles");
  const labels = useTableLabels(t("admin.users.title"));
  const manage = can("users.manage");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const [link, setLink] = useState<{ name: string; url: string; expiresAt: string } | null>(null);
  const [statusChange, setStatusChange] = useState<UserView | null>(null);
  const [addPostingFor, setAddPostingFor] = useState<UserView | null>(null);
  const [ending, setEnding] = useState<UserPostingView | null>(null);
  const [endDate, setEndDate] = useState(istToday());
  const selected = users.data?.find((u) => u.id === selectedId) ?? null;
  const refs = {
    designations: desigs.data ?? [],
    departments: depts.data ?? [],
    offices: offices.data ?? [],
    roles: (roles.data ?? []).filter((r) => r.active),
  };

  const roleLabel = (code: string) => (t.has(`roles.${code}`) ? t(`roles.${code}`) : code);

  const columns = useMemo<ColumnDef<UserView, unknown>[]>(
    () => [
      { accessorKey: "name", header: t("admin.users.name"), enableHiding: false },
      {
        accessorKey: "username",
        header: t("admin.users.username"),
        cell: (c) => <span className="font-mono text-sm">{c.getValue<string>()}</span>,
      },
      {
        id: "designation",
        header: t("admin.users.designation"),
        accessorFn: (u) => current(u)?.designationName ?? "—",
      },
      {
        id: "scope",
        header: t("admin.users.scope"),
        accessorFn: (u) => scopeText(t, current(u)),
        meta: { hideBelow: "lg" },
      },
      {
        id: "roles",
        header: t("admin.users.roles"),
        accessorFn: (u) => (current(u)?.roleCodes ?? []).map(roleLabel).join(", "),
        meta: { hideBelow: "md" },
      },
      {
        accessorKey: "status",
        header: t("admin.status"),
        cell: (c) => (
          <StatusChip tone={STATUS_TONE[c.row.original.status]}>
            {t(`admin.users.status.${c.row.original.status}`)}
          </StatusChip>
        ),
      },
      {
        accessorKey: "lastLoginAt",
        header: t("admin.users.lastLogin"),
        cell: (c) => {
          const v = c.getValue<string | null>();
          return v ? <DateText value={v.slice(0, 10)} /> : "—";
        },
        meta: { hideBelow: "xl" },
      },
    ],
    [t],
  );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        eyebrow={t("admin.eyebrow")}
        title={t("admin.users.title")}
        meta={
          users.data ? (
            <StatusChip tone="manual">
              {t("admin.users.count", { count: users.data.length })}
            </StatusChip>
          ) : null
        }
      />
      <p className="max-w-3xl text-ink-muted">{t("admin.users.intro")}</p>
      {link ? (
        <Notice kind="ok">
          {t("admin.users.inviteReady", { name: link.name })}{" "}
          <code className="break-all rounded bg-sunken px-1 text-ink">{link.url}</code>{" "}
          {t("admin.users.inviteExpires")} <DateText value={link.expiresAt.slice(0, 10)} />
        </Notice>
      ) : null}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <DataTable
          columns={columns}
          data={users.data ?? []}
          getRowId={(u) => u.id}
          labels={labels}
          selectedRowId={selectedId}
          onRowActivate={(u) => setSelectedId(u.id)}
          toolbar={
            manage ? (
              <Button onClick={() => setInviting(true)}>{t("admin.users.invite")}</Button>
            ) : undefined
          }
        />
        <Card className="self-start">
          <CardHeader>
            <CardTitle>{selected ? selected.name : t("admin.users.pickOne")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {selected ? (
              <>
                <p className="text-sm text-ink-muted">
                  {selected.username}
                  {selected.email ? ` · ${selected.email}` : ""}
                </p>
                <h3 className="font-semibold">{t("admin.users.postings")}</h3>
                {selected.postings.length === 0 ? (
                  <p className="text-ink-muted">{t("admin.empty")}</p>
                ) : null}
                <ul className="flex flex-col gap-2">
                  {selected.postings.map((p) => (
                    <li key={p.id} className="rounded-md border border-line p-3">
                      <p className="font-medium">
                        {p.designationName ?? t("admin.users.noDesignation")}
                        {p.isActing ? ` (${t("admin.users.acting")})` : ""}
                      </p>
                      <p className="text-sm">{scopeText(t, p)}</p>
                      <p className="text-sm">{p.roleCodes.map(roleLabel).join(", ")}</p>
                      <p className="text-sm text-ink-muted">
                        <DateText value={p.fromDate} /> –{" "}
                        {p.toDate ? <DateText value={p.toDate} /> : t("admin.current")}
                      </p>
                      {manage && !p.toDate ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="mt-2"
                          onClick={() => {
                            setEndDate(istToday());
                            setEnding(p);
                          }}
                        >
                          {t("admin.users.endPosting")}
                        </Button>
                      ) : null}
                    </li>
                  ))}
                </ul>
                {manage ? (
                  <div className="flex flex-wrap gap-2">
                    {selected.status !== "DISABLED" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setAddPostingFor(selected)}
                      >
                        {t("admin.users.addPosting")}
                      </Button>
                    ) : null}
                    {selected.status === "INVITED" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          const r = await call<InviteCreated>(`/users/${selected.id}/invites`, {
                            method: "POST",
                          });
                          if (r.ok)
                            setLink({
                              name: selected.name,
                              url: `${window.location.origin}/invite#${r.body.token}`,
                              expiresAt: r.body.expiresAt,
                            });
                        }}
                      >
                        {t("admin.users.reissue")}
                      </Button>
                    ) : null}
                    <Button
                      size="sm"
                      variant={selected.status === "DISABLED" ? "primary" : "danger"}
                      onClick={() => setStatusChange(selected)}
                    >
                      {selected.status === "DISABLED"
                        ? t("admin.users.reactivate")
                        : t("admin.users.deactivate")}
                    </Button>
                  </div>
                ) : null}
              </>
            ) : (
              <p className="text-ink-muted">{t("admin.users.pickHint")}</p>
            )}
          </CardContent>
        </Card>
      </div>

      <PostingDialog
        mode="invite"
        open={inviting}
        onOpenChange={setInviting}
        refs={refs}
        onDone={(r, name) => {
          void users.reload();
          if (r)
            setLink({
              name,
              url: `${window.location.origin}/invite#${r.token}`,
              expiresAt: r.expiresAt,
            });
        }}
      />
      <PostingDialog
        mode="posting"
        user={addPostingFor}
        open={addPostingFor !== null}
        onOpenChange={(o) => !o && setAddPostingFor(null)}
        refs={refs}
        onDone={() => void users.reload()}
      />
      <ReasonDialog
        open={statusChange !== null}
        onOpenChange={(o) => !o && setStatusChange(null)}
        title={
          statusChange?.status === "DISABLED"
            ? t("admin.users.reactivateTitle", { name: statusChange?.name ?? "" })
            : t("admin.users.deactivateTitle", { name: statusChange?.name ?? "" })
        }
        description={
          statusChange?.status === "DISABLED" ? undefined : t("admin.users.deactivateHint")
        }
        confirmLabel={
          statusChange?.status === "DISABLED"
            ? t("admin.users.reactivate")
            : t("admin.users.deactivate")
        }
        danger={statusChange?.status !== "DISABLED"}
        onConfirm={async (reason) => {
          const action = statusChange!.status === "DISABLED" ? "reactivate" : "deactivate";
          const r = await call(`/users/${statusChange!.id}/${action}`, {
            method: "POST",
            body: { reason },
          });
          if (r.ok) void users.reload();
          return r;
        }}
      />
      <ReasonDialog
        open={ending !== null}
        onOpenChange={(o) => !o && setEnding(null)}
        title={t("admin.users.endPosting")}
        confirmLabel={t("admin.end")}
        extra={
          <Field label={t("admin.lastDay")} required>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </Field>
        }
        onConfirm={async (reason) => {
          const r = await call(`/postings/${ending!.id}/end`, {
            method: "POST",
            body: { toDate: endDate, reason },
          });
          if (r.ok) void users.reload();
          return r;
        }}
      />
    </div>
  );
}

function current(u: UserView): UserPostingView | undefined {
  const today = istToday();
  return (
    u.postings.find((p) => p.fromDate <= today && (!p.toDate || p.toDate >= today)) ?? u.postings[0]
  );
}

function scopeText(t: ReturnType<typeof useTranslations>, p: UserPostingView | undefined): string {
  if (!p) return "—";
  if (p.scopeType === "ALL") return t("admin.users.scopeAll");
  return p.scopeNames.join(", ");
}

interface Refs {
  designations: DesignationView[];
  departments: DepartmentView[];
  offices: OfficeView[];
  roles: RoleRow[];
}

/** Invite a new user (creates the user with one posting) or add a posting to an existing one. */
function PostingDialog({
  mode,
  user,
  open,
  onOpenChange,
  refs,
  onDone,
}: {
  mode: "invite" | "posting";
  user?: UserView | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  refs: Refs;
  onDone: (r: InviteCreated | null, name: string) => void;
}) {
  const t = useTranslations();
  const { call } = useAdmin();
  const errorText = useErrorText();
  const name = useBilingual();
  const blank = {
    name: "",
    username: "",
    email: "",
    designationId: "",
    scopeType: "DEPARTMENTS" as "ALL" | "DEPARTMENTS" | "OFFICES",
    scopeIds: [] as string[],
    roleCodes: [] as string[],
    fromDate: istToday(),
    isActing: false,
  };
  const [f, setF] = useState(blank);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      setF(blank);
      setErr(null);
    }
  }, [open]);

  const scopeOptions =
    f.scopeType === "DEPARTMENTS"
      ? refs.departments
      : f.scopeType === "OFFICES"
        ? refs.offices
        : [];
  const toggle = (list: string[], v: string) =>
    list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    if (f.roleCodes.length === 0) {
      setErr(t("admin.users.pickRole"));
      return;
    }
    if (f.scopeType !== "ALL" && f.scopeIds.length === 0) {
      setErr(t("admin.users.pickScope"));
      return;
    }
    const posting = {
      designationId: f.designationId || null,
      scopeType: f.scopeType,
      scopeIds: f.scopeType === "ALL" ? [] : f.scopeIds,
      roleCodes: f.roleCodes,
    };
    setBusy(true);
    const r =
      mode === "invite"
        ? await call<InviteCreated>("/users/invites", {
            method: "POST",
            body: { name: f.name, username: f.username, email: f.email, ...posting },
          })
        : await call("/postings", {
            method: "POST",
            body: { userId: user!.id, fromDate: f.fromDate, isActing: f.isActing, ...posting },
          });
    setBusy(false);
    if (r.ok) {
      onOpenChange(false);
      onDone(mode === "invite" ? (r.body as InviteCreated) : null, f.name);
    } else setErr(errorText(r.body));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={
          mode === "invite"
            ? t("admin.users.invite")
            : t("admin.users.addPostingFor", { name: user?.name ?? "" })
        }
        {...(mode === "invite" ? { description: t("admin.users.inviteHint") } : {})}
        closeLabel={t("common.close")}
        className="max-h-[90vh] overflow-y-auto"
      >
        <form onSubmit={submit} className="flex flex-col gap-4">
          {mode === "invite" ? (
            <>
              <Field label={t("admin.users.name")} required>
                <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
              </Field>
              <Field
                label={t("admin.users.username")}
                hint={t("admin.users.usernameHint")}
                required
              >
                <Input
                  className="font-mono"
                  value={f.username}
                  onChange={(e) => setF({ ...f, username: e.target.value.trim() })}
                />
              </Field>
              <Field label={t("admin.users.email")} required>
                <Input
                  type="email"
                  value={f.email}
                  onChange={(e) => setF({ ...f, email: e.target.value })}
                />
              </Field>
            </>
          ) : (
            <>
              <Field label={t("admin.from")} required>
                <Input
                  type="date"
                  value={f.fromDate}
                  onChange={(e) => setF({ ...f, fromDate: e.target.value })}
                />
              </Field>
              <label className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  className="size-5"
                  checked={f.isActing}
                  onChange={(e) => setF({ ...f, isActing: e.target.checked })}
                />
                {t("admin.users.actingLabel")}
              </label>
            </>
          )}
          <Field label={t("admin.users.designation")}>
            <Select
              value={f.designationId}
              onChange={(e) => setF({ ...f, designationId: e.target.value })}
            >
              <option value="">{t("admin.users.noDesignation")}</option>
              {refs.designations
                .filter((d) => d.active)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {name(d.nameEn, d.nameMr)}
                  </option>
                ))}
            </Select>
          </Field>
          <Field label={t("admin.users.scope")} required>
            <Select
              value={f.scopeType}
              onChange={(e) =>
                setF({ ...f, scopeType: e.target.value as typeof f.scopeType, scopeIds: [] })
              }
            >
              <option value="DEPARTMENTS">{t("admin.users.scopeDepartments")}</option>
              <option value="OFFICES">{t("admin.users.scopeOffices")}</option>
              <option value="ALL">{t("admin.users.scopeAll")}</option>
            </Select>
          </Field>
          {scopeOptions.length ? (
            <fieldset className="flex flex-col gap-1">
              <legend className="mb-1 font-medium">{t("admin.users.scopePick")}</legend>
              <div className="grid max-h-48 grid-cols-1 gap-1 overflow-y-auto rounded-md border border-line p-2 sm:grid-cols-2">
                {scopeOptions
                  .filter((o) => o.active)
                  .map((o) => (
                    <label key={o.id} className="flex min-h-11 items-center gap-2">
                      <input
                        type="checkbox"
                        className="size-5"
                        checked={f.scopeIds.includes(o.id)}
                        onChange={() => setF({ ...f, scopeIds: toggle(f.scopeIds, o.id) })}
                      />
                      {name(o.nameEn, o.nameMr)}
                    </label>
                  ))}
              </div>
            </fieldset>
          ) : null}
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 font-medium">{t("admin.users.roles")}</legend>
            <div className="grid grid-cols-1 gap-1 rounded-md border border-line p-2 sm:grid-cols-2">
              {refs.roles.map((r) => (
                <label key={r.code} className="flex min-h-11 items-center gap-2">
                  <input
                    type="checkbox"
                    className="size-5"
                    checked={f.roleCodes.includes(r.code)}
                    onChange={() => setF({ ...f, roleCodes: toggle(f.roleCodes, r.code) })}
                  />
                  {t.has(`roles.${r.code}`) ? t(`roles.${r.code}`) : r.name_en}
                </label>
              ))}
            </div>
          </fieldset>
          {err ? <Notice kind="error">{err}</Notice> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              {t("admin.cancel")}
            </Button>
            <Button type="submit" loading={busy}>
              {mode === "invite" ? t("admin.users.sendInvite") : t("admin.add")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
