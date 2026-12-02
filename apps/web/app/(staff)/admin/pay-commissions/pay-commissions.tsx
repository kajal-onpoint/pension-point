"use client";

/**
 * Pay-commission master (brief Part 2 §2.1, Part 3 §3.2). Lists the state commissions (4th to 7th)
 * with their pay structures, when each is in force for this corporation (after it adopts the
 * commission's GR) and the commissions the corporation records itself, for example an 8th one or
 * its own scales. A second tab checks a pay against a level and fixes pay into a new commission,
 * the same checks the case intake uses.
 */
import type { PayCommissionView, PayConcordanceRowView, PayFitView, PayLevelsView } from "@pp/shared";
import {
  Button,
  DataTable,
  DateText,
  Dialog,
  DialogContent,
  Field,
  Input,
  PageHeader,
  Select,
  StatusChip,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  formatInr,
  type StatusTone,
} from "@pp/ui";
import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import {
  Notice,
  ReasonDialog,
  useAdmin,
  useBilingual,
  useErrorText,
  useResource,
  useTableLabels,
} from "../admin-kit";
import { PayConcordancePanel } from "../../cases/intake/pay-concordance-panel";
import { PayCommissionDialog } from "./pay-form";

const TONE: Record<string, StatusTone> = {
  IN_FORCE: "approved",
  ACTIVE: "approved",
  NOT_ADOPTED: "held",
  PENDING_APPROVAL: "in-progress",
  DRAFT: "draft",
  REJECTED: "rejected",
  SUPERSEDED: "draft",
  WITHDRAWN: "draft",
};

const rupees = (n: number | null | undefined) =>
  n == null ? "—" : formatInr(String(n), { paise: false });

export function PayCommissions() {
  const t = useTranslations();
  return (
    <div className="flex flex-col gap-4">
      <PageHeader eyebrow={t("admin.eyebrow")} title={t("admin.pay.title")} />
      <p className="max-w-3xl text-ink-muted">{t("admin.pay.intro")}</p>
      <Tabs defaultValue="list">
        <TabsList>
          <TabsTrigger value="list">{t("admin.pay.tabList")}</TabsTrigger>
          <TabsTrigger value="concordance">{t("admin.pay.tabConcordance")}</TabsTrigger>
          <TabsTrigger value="tools">{t("admin.pay.tabTools")}</TabsTrigger>
        </TabsList>
        <TabsContent value="list">
          <ListTab />
        </TabsContent>
        <TabsContent value="concordance">
          <ConcordanceTab />
        </TabsContent>
        <TabsContent value="tools">
          <ToolsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ConcordanceTab() {
  const t = useTranslations();
  const errorText = useErrorText();
  const rows = useResource<PayConcordanceRowView[]>("/pay-commissions/concordance-matrix");
  if (rows.loading) return <p className="text-ink-muted">{t("common.loading")}</p>;
  if (rows.error) return <Notice kind="error">{errorText(rows.error)}</Notice>;
  if (!rows.data?.length) return <p className="text-ink-muted">{t("admin.pay.concordanceEmpty")}</p>;
  return (
    <div className="flex flex-col gap-3">
      <p className="max-w-3xl text-sm text-ink-muted">{t("admin.pay.concordanceRefIntro")}</p>
      <PayConcordancePanel rows={rows.data} payCommission={null} />
    </div>
  );
}

function ListTab() {
  const t = useTranslations();
  const name = useBilingual();
  const { can } = useAdmin();
  const list = useResource<PayCommissionView[]>("/pay-commissions");
  const labels = useTableLabels(t("admin.pay.title"));
  const [open, setOpen] = useState<PayCommissionView | null>(null);
  const [creating, setCreating] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const columns = useMemo<ColumnDef<PayCommissionView, unknown>[]>(
    () => [
      {
        accessorKey: "code",
        header: t("admin.pay.code"),
        cell: (c) => (
          <span className="flex flex-col gap-1">
            <span className="font-mono font-semibold">{c.getValue<string>()}</span>
            {c.row.original.confidence === "VERIFY" ? (
              <StatusChip tone="held">{t("admin.grs.verify")}</StatusChip>
            ) : null}
          </span>
        ),
      },
      {
        id: "name",
        header: t("admin.pay.name"),
        accessorFn: (p) => name(p.nameEn, p.nameMr),
        enableHiding: false,
      },
      {
        accessorKey: "structureType",
        header: t("admin.pay.structure"),
        cell: (c) => t(`admin.pay.structures.${c.getValue<string>()}`),
        meta: { hideBelow: "md" },
      },
      {
        accessorKey: "statewideFrom",
        header: t("admin.pay.statewideFrom"),
        cell: (c) => <DateText value={c.getValue<string>()} />,
        meta: { hideBelow: "lg" },
      },
      {
        id: "inForce",
        header: t("admin.pay.inForceHere"),
        accessorFn: (p) => p.effectiveFrom ?? "",
        cell: (c) => {
          const p = c.row.original;
          if (!p.effectiveFrom) return "—";
          return (
            <span className="whitespace-nowrap">
              <DateText value={p.effectiveFrom} /> –{" "}
              {p.effectiveTo ? <DateText value={p.effectiveTo} /> : t("admin.grs.open_ended")}
            </span>
          );
        },
      },
      {
        accessorKey: "state",
        header: t("admin.status"),
        cell: (c) => (
          <span className="flex flex-col gap-1">
            <StatusChip tone={TONE[c.getValue<string>()] ?? "draft"}>
              {t(`admin.pay.states.${c.getValue<string>()}`)}
            </StatusChip>
            {c.row.original.source === "TENANT" ? (
              <span className="text-sm text-ink-muted">
                {t(
                  c.row.original.replacesState
                    ? "admin.pay.ownTablesFor"
                    : "admin.pay.recordedHere",
                )}
              </span>
            ) : null}
          </span>
        ),
      },
      {
        id: "actions",
        header: t("admin.actions"),
        enableSorting: false,
        cell: (c) => (
          <Button size="sm" variant="outline" onClick={() => setOpen(c.row.original)}>
            {t("admin.grs.open")}
          </Button>
        ),
      },
    ],
    [t, name],
  );

  return (
    <div className="flex flex-col gap-4 pt-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="grow" />
        {can("rules.edit") ? (
          <Button onClick={() => setCreating(true)}>{t("admin.pay.record")}</Button>
        ) : null}
      </div>
      {msg ? <Notice kind={msg.kind}>{msg.text}</Notice> : null}
      <DataTable columns={columns} data={list.data ?? []} getRowId={(p) => p.id} labels={labels} />
      {open ? (
        <PayDetailDialog
          entry={open}
          all={list.data ?? []}
          onClose={() => setOpen(null)}
          onDone={(text) => {
            setOpen(null);
            setMsg({ kind: "ok", text });
            void list.reload();
          }}
        />
      ) : null}
      <PayCommissionDialog
        open={creating}
        onOpenChange={setCreating}
        codes={[...new Set((list.data ?? []).map((p) => p.code))]}
        onSaved={(text) => {
          setCreating(false);
          setMsg({ kind: "ok", text });
          void list.reload();
        }}
      />
    </div>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function PayDetailDialog({
  entry,
  all,
  onClose,
  onDone,
}: {
  entry: PayCommissionView;
  all: PayCommissionView[];
  onClose: () => void;
  onDone: (text: string) => void;
}) {
  const t = useTranslations();
  const name = useBilingual();
  const { can, call } = useAdmin();
  const errorText = useErrorText();
  const levels = useResource<PayLevelsView>(`/pay-commissions/records/${entry.id}/levels`);
  const [error, setError] = useState<string | null>(null);
  const [reasonFor, setReasonFor] = useState<"reject" | "return" | "withdraw" | null>(null);
  const [form, setForm] = useState<"edit" | "newVersion" | "ownTables" | null>(null);
  const rec = entry.tenantRecord;

  async function post(action: string, ok: string) {
    setError(null);
    const r = await call(`/pay-commissions/records/${entry.id}/${action}`, {
      method: "POST",
      body: { version: rec?.version },
    });
    if (r.ok) onDone(ok);
    else setError(errorText(r.body));
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title={`${entry.code} · ${name(entry.nameEn, entry.nameMr)}`}
        description={t(`admin.pay.structures.${entry.structureType}`)}
        closeLabel={t("common.close")}
        className="max-h-[92vh] w-[min(96vw,56rem)] overflow-y-auto"
      >
        <div className="flex flex-col gap-4">
          <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
            <Info
              label={t("admin.pay.statewideFrom")}
              value={<DateText value={entry.statewideFrom} />}
            />
            <Info
              label={t("admin.pay.inForceHere")}
              value={
                entry.effectiveFrom ? (
                  <>
                    <DateText value={entry.effectiveFrom} /> –{" "}
                    {entry.effectiveTo ? (
                      <DateText value={entry.effectiveTo} />
                    ) : (
                      t("admin.grs.open_ended")
                    )}
                  </>
                ) : (
                  "—"
                )
              }
            />
            <Info
              label={t("admin.status")}
              value={
                <StatusChip tone={TONE[entry.state] ?? "draft"}>
                  {t(`admin.pay.states.${entry.state}`)}
                </StatusChip>
              }
            />
            <Info label={t("admin.pay.gr")} value={entry.gr?.grNo ?? "—"} />
            <Info
              label={t("admin.pay.fitment")}
              value={
                entry.fitment
                  ? `× ${entry.fitment.factor}${entry.fitment.round_up_to ? ` · ${t("admin.pay.roundUpTo", { n: entry.fitment.round_up_to })}` : ""}`
                  : "—"
              }
            />
            <Info label={t("admin.pay.concordanceFrom")} value={entry.concordanceFrom ?? "—"} />
            {rec?.decisionReason ? (
              <Info label={t("admin.reason")} value={rec.decisionReason} />
            ) : null}
          </dl>
          {entry.confidence === "VERIFY" ? (
            <Notice kind="error">{t("admin.pay.verifyNote")}</Notice>
          ) : null}
          {entry.state === "NOT_ADOPTED" ? (
            <Notice kind="ok">
              {t("admin.pay.notAdoptedNote")}{" "}
              <Link className="underline" href="/admin/grs">
                {t("admin.pay.openGrs")}
              </Link>
            </Notice>
          ) : null}
          {entry.note ? <p className="text-sm text-ink-muted">{entry.note}</p> : null}
          {levels.data ? <LevelsView data={levels.data} /> : null}
          {error ? <Notice kind="error">{error}</Notice> : null}
          <div className="flex flex-wrap justify-end gap-2">
            {entry.source === "STATE" && can("rules.edit") ? (
              <Button variant="outline" onClick={() => setForm("ownTables")}>
                {t("admin.pay.recordOwnTables")}
              </Button>
            ) : null}
            {rec?.status === "DRAFT" && can("rules.edit") ? (
              <>
                <Button variant="ghost" onClick={() => setReasonFor("withdraw")}>
                  {t("admin.grs.withdraw")}
                </Button>
                <Button variant="outline" onClick={() => setForm("edit")}>
                  {t("admin.edit")}
                </Button>
                <Button onClick={() => void post("submit", t("admin.pay.submitted"))}>
                  {t("admin.grs.submit")}
                </Button>
              </>
            ) : null}
            {rec?.status === "PENDING_APPROVAL" && can("rules.activate") ? (
              <>
                <Button variant="ghost" onClick={() => setReasonFor("return")}>
                  {t("admin.grs.return")}
                </Button>
                <Button variant="outline" onClick={() => setReasonFor("reject")}>
                  {t("admin.grs.reject")}
                </Button>
                <Button onClick={() => void post("approve", t("admin.pay.approved"))}>
                  {t("admin.grs.approve")}
                </Button>
              </>
            ) : null}
            {rec?.status === "ACTIVE" && can("rules.edit") ? (
              <Button variant="outline" onClick={() => setForm("newVersion")}>
                {t("admin.pay.newVersion")}
              </Button>
            ) : null}
          </div>
        </div>
        <ReasonDialog
          open={reasonFor !== null}
          onOpenChange={(o) => !o && setReasonFor(null)}
          title={reasonFor ? t(`admin.grs.${reasonFor}`) : ""}
          confirmLabel={reasonFor ? t(`admin.grs.${reasonFor}`) : ""}
          danger={reasonFor === "reject"}
          onConfirm={async (reason) => {
            const r = await call(`/pay-commissions/records/${entry.id}/${reasonFor}`, {
              method: "POST",
              body: { version: rec?.version, reason },
            });
            if (r.ok) onDone(t("admin.grs.done"));
            return r;
          }}
        />
        {form && levels.data ? (
          <PayCommissionDialog
            open
            onOpenChange={(o) => !o && setForm(null)}
            codes={[...new Set(all.map((p) => p.code))]}
            mode={form === "edit" ? "edit" : form === "newVersion" ? "newVersion" : "create"}
            recordId={entry.id}
            initial={{ entry, levels: levels.data }}
            onSaved={(text) => {
              setForm(null);
              onDone(text);
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

/** Levels of one commission, shaped by its structure, and its concordance. */
export function LevelsView({ data }: { data: PayLevelsView }) {
  const t = useTranslations();
  const [level, setLevel] = useState(data.levels[0]?.code ?? "");
  const cur = data.levels.find((l) => l.code === level);
  return (
    <div className="flex flex-col gap-3">
      <h3 className="font-semibold">
        {t("admin.pay.levels")} ({data.levels.length})
      </h3>
      {data.structureType === "PAY_MATRIX" ? (
        <>
          <Field label={t("admin.pay.level")} className="w-48">
            <Select value={level} onChange={(e) => setLevel(e.target.value)}>
              {data.levels.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.code}
                </option>
              ))}
            </Select>
          </Field>
          <ol className="grid grid-cols-2 gap-1 sm:grid-cols-4 md:grid-cols-5">
            {(cur?.cells ?? []).map((c, i) => (
              <li key={i} className="rounded border border-line px-2 py-1 text-sm">
                <span className="text-ink-muted">{i + 1}. </span>
                <span className="font-mono">{rupees(c)}</span>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <div className="max-h-80 overflow-auto">
          <table className="w-full text-left">
            <caption className="sr-only">{t("admin.pay.levels")}</caption>
            <thead>
              <tr className="border-b border-line text-sm text-ink-muted">
                <th className="py-2 pr-3">{t("admin.pay.level")}</th>
                {data.structureType === "SCALE" ? (
                  <th className="py-2">{t("admin.pay.scale")}</th>
                ) : (
                  <>
                    <th className="py-2 pr-3">{t("admin.pay.band")}</th>
                    <th className="py-2 pr-3">{t("admin.pay.bandRange")}</th>
                    <th className="py-2">{t("admin.pay.gradePay")}</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {data.levels.map((l) => (
                <tr key={l.code} className="border-b border-line">
                  <td className="py-1 pr-3 font-mono text-sm">{l.code}</td>
                  {data.structureType === "SCALE" ? (
                    <td className="py-1 font-mono text-sm">{l.scale}</td>
                  ) : (
                    <>
                      <td className="py-1 pr-3">{l.band}</td>
                      <td className="py-1 pr-3 whitespace-nowrap">
                        {rupees(l.band_min)} – {rupees(l.band_max)}
                      </td>
                      <td className="py-1">{rupees(l.grade_pay)}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data.concordance.length ? (
        <details>
          <summary className="cursor-pointer font-semibold">
            {t("admin.pay.concordance", { from: data.concordanceFrom ?? "" })} (
            {data.concordance.length})
          </summary>
          <table className="mt-2 w-full text-left">
            <caption className="sr-only">{t("admin.pay.concordance", { from: "" })}</caption>
            <thead>
              <tr className="border-b border-line text-sm text-ink-muted">
                <th className="py-2 pr-3">{data.concordanceFrom}</th>
                <th className="py-2">{data.code}</th>
              </tr>
            </thead>
            <tbody>
              {data.concordance.map((c) => (
                <tr key={c.from_level} className="border-b border-line font-mono text-sm">
                  <td className="py-1 pr-3">{c.from_level}</td>
                  <td className="py-1">{c.to_level}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      ) : null}
    </div>
  );
}

/** Check a pay against a level, and fix pay into the next commission. */
function ToolsTab() {
  const t = useTranslations();
  const { call } = useAdmin();
  const errorText = useErrorText();
  const list = useResource<PayCommissionView[]>("/pay-commissions");
  const live = (list.data ?? []).filter((p) => p.state === "IN_FORCE");
  const [date, setDate] = useState("");
  const [onDate, setOnDate] = useState<string | null>(null);
  const [toCode, setToCode] = useState("");
  const target = live.find((p) => p.code === toCode);
  const fromCode = target?.concordanceFrom ?? "";
  const fromLevels = useResource<PayLevelsView>(
    `/pay-commissions/${encodeURIComponent(fromCode || "4PC")}/levels`,
  );
  const [fromLevel, setFromLevel] = useState("");
  const [basic, setBasic] = useState("");
  const [gp, setGp] = useState("");
  const [fit, setFit] = useState<PayFitView | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function lookup() {
    setError(null);
    const r = await call<{ payCommission: PayCommissionView | null }>(
      `/pay-commissions/in-force?date=${date}`,
    );
    if (r.ok) setOnDate(r.body.payCommission?.code ?? "—");
    else setError(errorText(r.body));
  }
  async function runFit() {
    setError(null);
    const r = await call<PayFitView>("/pay-commissions/fit", {
      method: "POST",
      body: {
        fromCode,
        fromLevel,
        basic: Number(basic),
        gradePay: gp ? Number(gp) : null,
        toCode,
      },
    });
    if (r.ok) setFit(r.body);
    else setError(errorText(r.body));
  }

  return (
    <div className="flex max-w-3xl flex-col gap-6 pt-4">
      <section className="flex flex-col gap-3">
        <h3 className="font-semibold">{t("admin.pay.whichOnDate")}</h3>
        <div className="flex flex-wrap items-end gap-3">
          <Field label={t("admin.pay.eventDate")} className="w-56">
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Button variant="outline" disabled={!date} onClick={() => void lookup()}>
            {t("admin.pay.lookUp")}
          </Button>
          {onDate ? <span className="text-lg font-semibold">{onDate}</span> : null}
        </div>
      </section>
      <section className="flex flex-col gap-3">
        <h3 className="font-semibold">{t("admin.pay.fitTitle")}</h3>
        <p className="text-ink-muted">{t("admin.pay.fitIntro")}</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={t("admin.pay.toCommission")}>
            <Select
              value={toCode}
              onChange={(e) => {
                setToCode(e.target.value);
                setFromLevel("");
                setFit(null);
              }}
            >
              <option value="">—</option>
              {live
                .filter((p) => p.concordanceFrom)
                .map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.code} ({t("admin.pay.fromCommission")} {p.concordanceFrom})
                  </option>
                ))}
            </Select>
          </Field>
          <Field label={t("admin.pay.fromLevel", { code: fromCode })}>
            <Select
              value={fromLevel}
              disabled={!fromCode}
              onChange={(e) => {
                setFromLevel(e.target.value);
                const l = fromLevels.data?.levels.find((x) => x.code === e.target.value);
                if (l?.grade_pay != null) setGp(String(l.grade_pay));
              }}
            >
              <option value="">—</option>
              {fromCode
                ? (fromLevels.data?.levels ?? []).map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.code}
                    </option>
                  ))
                : null}
            </Select>
          </Field>
          <Field label={t("admin.pay.basic")}>
            <Input inputMode="numeric" value={basic} onChange={(e) => setBasic(e.target.value)} />
          </Field>
          <Field label={t("admin.pay.gradePay")}>
            <Input inputMode="numeric" value={gp} onChange={(e) => setGp(e.target.value)} />
          </Field>
        </div>
        <div>
          <Button disabled={!toCode || !fromLevel || !basic} onClick={() => void runFit()}>
            {t("admin.pay.fit")}
          </Button>
        </div>
        {error ? <Notice kind="error">{error}</Notice> : null}
        {fit ? (
          fit.ok ? (
            <div className="rounded-md border border-line p-3">
              <ol className="flex flex-col gap-1">
                {fit.steps.map((s, i) => (
                  <li key={i} className="flex justify-between gap-4">
                    <span>{s.text}</span>
                    <span className="font-mono">
                      {typeof s.value === "number" ? rupees(s.value) : s.value}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="mt-2 font-semibold">
                {t("admin.pay.fitResult", {
                  level: fit.level ?? "",
                  pay: rupees(fit.basic),
                })}
              </p>
              {fit.capped ? <Notice kind="error">{t("admin.pay.capped")}</Notice> : null}
            </div>
          ) : (
            <Notice kind="error">{t(`admin.pay.fitErrors.${fit.error}`)}</Notice>
          )
        ) : null}
      </section>
    </div>
  );
}
