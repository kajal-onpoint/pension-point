"use client";

import {
  NUMBER_SERIES_RESET_POLICIES,
  NUMBER_SERIES_TOKENS,
  formatNumber,
  validatePattern,
  type NumberSeriesResetPolicy,
  type NumberSeriesView,
  type TenantProfileView,
} from "@pp/shared";
import {
  Button,
  Card,
  CardContent,
  DataTable,
  DateText,
  Dialog,
  DialogContent,
  Field,
  Input,
  PageHeader,
  Select,
  StatusChip,
  Textarea,
} from "@pp/ui";
import type { ColumnDef } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Notice,
  ReasonDialog,
  useAdmin,
  useErrorText,
  useResource,
  useTableLabels,
} from "../admin-kit";

const istToday = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);

/** Story 1.3 (PP-2-10): patterns with live preview; a change is proposed, then approved by a second admin. */
export function NumberSeriesScreen() {
  const t = useTranslations();
  const { can, call } = useAdmin();
  const list = useResource<NumberSeriesView[]>("/config/number-series");
  const profile = useResource<TenantProfileView>("/config/profile");
  const labels = useTableLabels(t("admin.ns.title"));
  const [editing, setEditing] = useState<NumberSeriesView | null>(null);
  const [rejecting, setRejecting] = useState<NumberSeriesView | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const errorText = useErrorText();
  const canEdit = can("config.number_series.edit");
  const canPublish = can("config.number_series.publish");

  async function approve(s: NumberSeriesView) {
    setMsg(null);
    const r = await call(`/config/number-series/${s.id}/approve`, {
      method: "POST",
      body: { version: s.version },
    });
    if (r.ok) {
      setMsg({
        kind: "ok",
        text: t("admin.ns.approved", { docType: t(`admin.ns.doc.${s.docType}`) }),
      });
      void list.reload();
    } else setMsg({ kind: "error", text: errorText(r.body) });
  }

  const docLabel = (d: string) => (t.has(`admin.ns.doc.${d}`) ? t(`admin.ns.doc.${d}`) : d);

  const columns = useMemo<ColumnDef<NumberSeriesView, unknown>[]>(
    () => [
      {
        accessorKey: "docType",
        header: t("admin.ns.document"),
        cell: (c) => docLabel(c.getValue<string>()),
        enableHiding: false,
      },
      {
        accessorKey: "pattern",
        header: t("admin.ns.pattern"),
        cell: (c) => <code className="text-sm">{c.getValue<string>()}</code>,
      },
      {
        accessorKey: "resetPolicy",
        header: t("admin.ns.reset"),
        cell: (c) => t(`admin.ns.resetPolicy.${c.getValue<string>()}`),
        meta: { hideBelow: "md" },
      },
      {
        accessorKey: "currentValue",
        header: t("admin.ns.issued"),
        cell: (c) => <span className="tabular">{c.getValue<number>()}</span>,
        meta: { hideBelow: "lg" },
      },
      {
        accessorKey: "nextPreview",
        header: t("admin.ns.next"),
        cell: (c) => <code className="text-sm font-semibold">{c.getValue<string>()}</code>,
      },
      {
        id: "state",
        header: t("admin.status"),
        accessorFn: (s) => (s.pending ? "pending" : "published"),
        cell: (c) =>
          c.row.original.pending ? (
            <StatusChip tone="in-progress">{t("admin.ns.pendingApproval")}</StatusChip>
          ) : (
            <StatusChip tone="approved">{t("admin.ns.published")}</StatusChip>
          ),
      },
      {
        id: "actions",
        header: t("admin.actions"),
        enableSorting: false,
        cell: (c) =>
          canEdit && !c.row.original.pending ? (
            <Button size="sm" variant="outline" onClick={() => setEditing(c.row.original)}>
              {t("admin.ns.change")}
            </Button>
          ) : null,
      },
    ],
    [t, canEdit],
  );

  const pending = (list.data ?? []).filter((s) => s.pending);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader eyebrow={t("admin.eyebrow")} title={t("admin.ns.title")} />
      <p className="max-w-3xl text-ink-muted">{t("admin.ns.intro")}</p>
      {msg ? <Notice kind={msg.kind}>{msg.text}</Notice> : null}
      {pending.length ? (
        <section aria-labelledby="ns-pending" className="flex flex-col gap-2">
          <h2 id="ns-pending" className="text-lg font-semibold">
            {t("admin.ns.waiting")}
          </h2>
          {pending.map((s) => (
            <Card key={s.id}>
              <CardContent className="flex flex-col gap-2 p-4">
                <p className="font-semibold">{docLabel(s.docType)}</p>
                <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[max-content_1fr]">
                  <dt className="text-ink-muted">{t("admin.ns.current")}</dt>
                  <dd>
                    <code>{s.pattern}</code> · {t(`admin.ns.resetPolicy.${s.resetPolicy}`)} →{" "}
                    <code>{s.nextPreview}</code>
                  </dd>
                  <dt className="text-ink-muted">{t("admin.ns.proposed")}</dt>
                  <dd>
                    <code>{s.pending!.pattern}</code> ·{" "}
                    {t(`admin.ns.resetPolicy.${s.pending!.resetPolicy}`)} →{" "}
                    <code className="font-semibold">{s.pending!.preview}</code>
                  </dd>
                  <dt className="text-ink-muted">{t("admin.ns.proposedBy")}</dt>
                  <dd>
                    {s.pending!.proposedByName ?? "—"} ·{" "}
                    <DateText value={s.pending!.proposedAt.slice(0, 10)} />
                  </dd>
                  <dt className="text-ink-muted">{t("admin.reason")}</dt>
                  <dd>{s.pending!.reason}</dd>
                </dl>
                {canPublish ? (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => void approve(s)}>
                      {t("admin.ns.approve")}
                    </Button>
                    <Button size="sm" variant="caution" onClick={() => setRejecting(s)}>
                      {t("admin.ns.reject")}
                    </Button>
                  </div>
                ) : (
                  <p className="text-sm text-ink-muted">{t("admin.ns.needsChecker")}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </section>
      ) : null}
      <DataTable
        columns={columns}
        data={list.data ?? []}
        getRowId={(s) => s.id}
        labels={labels}
        columnChooser={false}
      />
      <p className="text-sm text-ink-muted">
        {t("admin.ns.tokens")}{" "}
        {NUMBER_SERIES_TOKENS.map((tok) => (
          <code key={tok} className="mr-2">
            {tok === "SEQ" ? "{SEQ:5}" : `{${tok}}`}
          </code>
        ))}
      </p>
      <ProposeDialog
        series={editing}
        tenantCode={profile.data?.tenantCode ?? ""}
        fyStartMonth={profile.data?.fyStartMonth ?? 4}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setMsg({ kind: "ok", text: t("admin.ns.proposedOk") });
          void list.reload();
        }}
      />
      <ReasonDialog
        open={rejecting !== null}
        onOpenChange={(o) => !o && setRejecting(null)}
        title={t("admin.ns.rejectTitle")}
        confirmLabel={t("admin.ns.reject")}
        danger
        onConfirm={async (reason) => {
          const r = await call(`/config/number-series/${rejecting!.id}/reject`, {
            method: "POST",
            body: { version: rejecting!.version, reason },
          });
          if (r.ok) void list.reload();
          return r;
        }}
      />
    </div>
  );
}

function ProposeDialog({
  series,
  tenantCode,
  fyStartMonth,
  onClose,
  onSaved,
}: {
  series: NumberSeriesView | null;
  tenantCode: string;
  fyStartMonth: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations();
  const { call } = useAdmin();
  const errorText = useErrorText();
  const [pattern, setPattern] = useState("");
  const [reset, setReset] = useState<NumberSeriesResetPolicy>("NEVER");
  const [reason, setReason] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (series) {
      setPattern(series.pattern);
      setReset(series.resetPolicy);
      setReason("");
      setErr(null);
    }
  }, [series]);

  const issues = validatePattern(pattern, reset);
  const today = istToday();
  const preview = (seq: number) =>
    formatNumber(pattern, {
      tenantCode,
      date: today,
      fyStartMonth,
      seq,
      dept: "HEALTH",
      billType: "R",
    });

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (reason.trim().length < 5) {
      setErr(t("errors.common.reasonRequired"));
      return;
    }
    setBusy(true);
    const r = await call(`/config/number-series/${series!.id}/propose`, {
      method: "POST",
      body: { pattern, resetPolicy: reset, version: series!.version, reason: reason.trim() },
    });
    setBusy(false);
    if (r.ok) {
      onClose();
      onSaved();
    } else setErr(errorText(r.body));
  }

  return (
    <Dialog open={series !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title={t("admin.ns.changeTitle", {
          docType: series
            ? t.has(`admin.ns.doc.${series.docType}`)
              ? t(`admin.ns.doc.${series.docType}`)
              : series.docType
            : "",
        })}
        description={t("admin.ns.changeHint")}
        closeLabel={t("common.close")}
      >
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Field
            label={t("admin.ns.pattern")}
            required
            error={issues.length ? issues.map((i) => t(`errors.${i.code}`)).join(" ") : undefined}
          >
            <Input
              className="font-mono"
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
            />
          </Field>
          <Field label={t("admin.ns.reset")} required>
            <Select
              value={reset}
              onChange={(e) => setReset(e.target.value as NumberSeriesResetPolicy)}
            >
              {NUMBER_SERIES_RESET_POLICIES.map((p) => (
                <option key={p} value={p}>
                  {t(`admin.ns.resetPolicy.${p}`)}
                </option>
              ))}
            </Select>
          </Field>
          <div className="rounded-md bg-sunken p-3" aria-live="polite">
            <p className="text-sm text-ink-muted">{t("admin.ns.preview")}</p>
            {issues.length === 0 ? (
              <p className="font-mono">
                {preview(1)}, {preview(2)}, {preview(3)} …
              </p>
            ) : (
              <p className="text-status-bad">{t("admin.ns.fixFirst")}</p>
            )}
          </div>
          <Field label={t("admin.reason")} hint={t("admin.reasonHint")} required>
            <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
          {err ? <Notice kind="error">{err}</Notice> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              {t("admin.cancel")}
            </Button>
            <Button type="submit" loading={busy} disabled={issues.length > 0}>
              {t("admin.ns.submitForApproval")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
