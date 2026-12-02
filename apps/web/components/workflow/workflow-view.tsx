"use client";

import {
  Button,
  DateText,
  Field,
  Select,
  StageTracker,
  StatusChip,
  Textarea,
  type StageState,
  type StatusTone,
} from "@pp/ui";
import {
  CheckCircle2,
  CircleDot,
  CornerUpLeft,
  PauseCircle,
  PlayCircle,
  Undo2,
  XCircle,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { useApiErrorText, type ApiErrorBody } from "../../lib/use-api";

export interface Label {
  en: string;
  mr?: string;
}

/** The API's workflow view (WorkflowRuntime.view). */
export interface WorkflowView {
  instanceId: string;
  version: number;
  processType: string;
  definitionVersion: number;
  status: string;
  currentStage: {
    key: string;
    name: Label;
    actions: string[];
    returnTargets: { key: string; name: string | null }[];
    checklist: { key: string; label: Label }[];
    requiredDocuments: string[];
    slaDays: number | null;
    dueDay: number | null;
    system: boolean;
  } | null;
  stageEnteredAt: string;
  slaDueAt: string | null;
  sla: "NONE" | "PAUSED" | "ON_TRACK" | "DUE_SOON" | "OVERDUE";
  externalStatus: string | null;
  progress: {
    key: string;
    name: Label;
    state: "done" | "current" | "returned" | "upcoming" | "skipped";
  }[];
  availableActions: string[];
  timeline: {
    id: string;
    action: string;
    fromStageName: string | null;
    toStageName: string | null;
    actorName: string | null;
    onBehalf: boolean;
    remarks: string | null;
    skipped: string[];
    externalStatus: string | null;
    hooks: string[];
    at: string;
  }[];
  routing: {
    workflowStatus: string;
    pendingAt: Label | null;
    pendingFrom: { key: string; name: string | null } | null;
    pendingWith: string | null;
    stageEnteredAt: string;
    lastForward: {
      action: string;
      fromName: string | null;
      toName: string | null;
      actorName: string | null;
      at: string;
    } | null;
  };
}

export function useLabel() {
  const locale = useLocale();
  return (l: Label | null | undefined) =>
    l ? (locale === "mr" && l.mr && !l.mr.startsWith("[") ? l.mr : l.en) : "";
}

/** Where the file is in the chain: current stage, who forwarded it, and who must act. */
export function WorkflowRoutingBanner({
  view,
  caseStatus,
}: {
  view: WorkflowView;
  caseStatus?: string;
}) {
  const t = useTranslations("wf");
  const label = useLabel();
  const r = view.routing;
  const fmt = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
  const statusKey = caseStatus ?? r.workflowStatus;
  const pendingStage = r.pendingAt ? label(r.pendingAt) : "—";
  const fromStage = r.pendingFrom?.name ?? "—";
  const last = r.lastForward;

  return (
    <section
      aria-label={t("routing.title")}
      className="rounded-xl border border-brand/25 bg-gradient-to-br from-brand/[0.06] via-surface to-surface p-3 shadow-sm sm:p-4"
    >
      <h2 className="text-xs font-bold uppercase tracking-wide text-brand">{t("routing.title")}</h2>
      <dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-line/80 bg-surface/80 px-3 py-2">
          <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
            {t("routing.currentStatus")}
          </dt>
          <dd className="mt-1">
            <StatusChip tone={statusKey === "ON_HOLD" ? "held" : statusKey === "RETURNED" ? "returned" : "in-progress"}>
              {t.has(`caseStatus.${statusKey}`) ? t(`caseStatus.${statusKey}`) : statusKey}
            </StatusChip>
          </dd>
        </div>
        <div className="rounded-lg border border-line/80 bg-surface/80 px-3 py-2">
          <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
            {t("routing.pendingAt")}
          </dt>
          <dd className="mt-1 text-sm font-semibold text-ink">{pendingStage}</dd>
          {r.pendingWith ? (
            <dd className="mt-0.5 text-xs text-ink-muted">{t("routing.withOfficer", { name: r.pendingWith })}</dd>
          ) : view.currentStage?.system ? (
            <dd className="mt-0.5 text-xs text-ink-muted">{t("waitingSystem", { stage: pendingStage })}</dd>
          ) : (
            <dd className="mt-0.5 text-xs text-ink-muted">{t("routing.sharedQueue")}</dd>
          )}
        </div>
        <div className="rounded-lg border border-line/80 bg-surface/80 px-3 py-2">
          <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
            {t("routing.pendingFrom")}
          </dt>
          <dd className="mt-1 text-sm font-semibold text-ink">{fromStage}</dd>
          <dd className="mt-0.5 text-xs text-ink-muted">
            {t("routing.since")} <DateText value={r.stageEnteredAt} />
          </dd>
        </div>
        <div className="rounded-lg border border-line/80 bg-surface/80 px-3 py-2">
          <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
            {t("routing.lastForward")}
          </dt>
          {last ? (
            <>
              <dd className="mt-1 text-sm font-semibold leading-snug text-ink">
                {last.fromName && last.toName
                  ? t("routing.moved", { from: last.fromName, to: last.toName })
                  : (last.toName ?? last.fromName ?? "—")}
              </dd>
              <dd className="mt-0.5 text-xs text-ink-muted">
                {last.actorName ?? t("system")} · {fmt.format(new Date(last.at))}
              </dd>
            </>
          ) : (
            <dd className="mt-1 text-sm text-ink-muted">{t("routing.notForwardedYet")}</dd>
          )}
        </div>
      </dl>
    </section>
  );
}

export function slaTone(sla: WorkflowView["sla"]): StatusTone {
  return sla === "OVERDUE"
    ? "overdue"
    : sla === "DUE_SOON"
      ? "returned"
      : sla === "PAUSED"
        ? "held"
        : "in-progress";
}

/** Approval stages from the tenant's published definition, with skipped stages marked. */
export function WorkflowProgress({
  view,
  vertical = false,
}: {
  view: WorkflowView;
  vertical?: boolean;
}) {
  const t = useTranslations("wf");
  const label = useLabel();
  return (
    <StageTracker
      orientation={vertical ? "vertical" : "horizontal"}
      label={t("stagesLabel")}
      stages={view.progress.map((p) => ({
        key: p.key,
        label: label(p.name),
        state: (p.state === "skipped" ? "upcoming" : p.state) as StageState,
        ...(p.state === "skipped"
          ? { meta: t("skipped") }
          : p.state === "current" && view.slaDueAt
            ? {
                meta: (
                  <>
                    {t("due")} <DateText value={view.slaDueAt} />
                  </>
                ),
              }
            : {}),
      }))}
    />
  );
}

const ICON: Record<string, ReactNode> = {
  START: <CircleDot aria-hidden className="size-4 text-ink-muted" />,
  SUBMIT: <CheckCircle2 aria-hidden className="size-4 text-status-ok" />,
  APPROVE: <CheckCircle2 aria-hidden className="size-4 text-status-ok" />,
  RETURN: <CornerUpLeft aria-hidden className="size-4 text-accent-2" />,
  REJECT: <XCircle aria-hidden className="size-4 text-status-bad" />,
  HOLD: <PauseCircle aria-hidden className="size-4 text-ink-muted" />,
  RESUME: <PlayCircle aria-hidden className="size-4 text-ink-muted" />,
  WITHDRAW: <Undo2 aria-hidden className="size-4 text-ink-muted" />,
  STATUS_UPDATE: <CircleDot aria-hidden className="size-4 text-brand-2" />,
  REASSIGN: <CircleDot aria-hidden className="size-4 text-ink-muted" />,
};

/** Append-only timeline: who did what, at which stage, and why. */
export function Timeline({ view }: { view: WorkflowView }) {
  const t = useTranslations("wf");
  const fmt = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
  return (
    <ol className="flex flex-col gap-3" aria-label={t("timeline")}>
      {[...view.timeline].reverse().map((e) => (
        <li key={e.id} className="flex gap-3 border-b border-line pb-3 last:border-0">
          <span className="mt-1">{ICON[e.action]}</span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="font-semibold">
              {t(`event.${e.action === "APPROVE" && !e.toStageName ? "APPROVE_FINAL" : e.action}`, {
                from: e.fromStageName ?? "",
                to: e.toStageName ?? "",
                status: e.externalStatus ?? "",
              })}
            </p>
            <p className="text-sm text-ink-muted">
              {e.actorName ?? t("system")}
              {e.onBehalf ? ` · ${t("onBehalf")}` : ""} ·{" "}
              <span className="tabular">{fmt.format(new Date(e.at))}</span>
            </p>
            {e.remarks ? (
              <p className="rounded-md bg-sunken px-3 py-2 text-sm">“{e.remarks}”</p>
            ) : null}
            {e.skipped.length ? (
              <p className="text-sm text-ink-muted">
                {t("skippedStages", { stages: e.skipped.join(", ") })}
              </p>
            ) : null}
            {e.hooks.length ? (
              <p className="text-sm text-ink-muted">
                {t("hooksRan", { hooks: e.hooks.map((h) => t(`hook.${h}`)).join(", ") })}
              </p>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

export interface ActBody {
  action: string;
  remarks?: string | null;
  checklist?: Record<string, boolean>;
  returnTo?: string | null;
  version: number;
}

const NEEDS_REASON = new Set(["RETURN", "REJECT", "HOLD", "RESUME", "WITHDRAW", "REASSIGN"]);

/** "Your action" panel: checklist, remark and the actions the API says this user can take now. */
export function ActionPanel({
  view,
  onAct,
  blockedReason,
  title,
}: {
  view: WorkflowView;
  onAct: (body: ActBody) => Promise<ApiErrorBody | null>;
  /** shown instead of forward buttons (e.g. "run the calculation first") */
  blockedReason?: string | null;
  title?: string;
}) {
  const t = useTranslations("wf");
  const errorText = useApiErrorText();
  const label = useLabel();
  const stage = view.currentStage;
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const [remarks, setRemarks] = useState("");
  const [returnTo, setReturnTo] = useState(stage?.returnTargets[0]?.key ?? "");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const actions = view.availableActions.filter((a) => a !== "REASSIGN");

  if (!stage) return null;
  if (!actions.length) {
    return (
      <section className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-4">
        <h2 className="text-lg font-semibold">{title ?? t("yourAction")}</h2>
        <p className="text-ink-muted">
          {stage.system
            ? t("waitingSystem", { stage: label(stage.name) })
            : t("notYourStage", { stage: label(stage.name) })}
        </p>
      </section>
    );
  }

  const run = async (action: string) => {
    setError(null);
    if (NEEDS_REASON.has(action) && !remarks.trim()) {
      setError(t("reasonRequired"));
      return;
    }
    setBusy(action);
    const err = await onAct({
      action,
      remarks: remarks.trim() || null,
      checklist: ticks,
      returnTo: action === "RETURN" ? returnTo : null,
      version: view.version,
    });
    setBusy(null);
    if (err) setError(errorText(err));
    else {
      setRemarks("");
      setTicks({});
    }
  };
  const forward = actions.filter((a) => a === "SUBMIT" || a === "APPROVE");
  const allTicked = stage.checklist.every((c) => ticks[c.key]);

  return (
    <section
      aria-labelledby="action-title"
      className="flex flex-col gap-4 rounded-lg border-2 border-brand/30 bg-surface p-4"
    >
      <div className="flex flex-col gap-1">
        <h2 id="action-title" className="text-lg font-semibold">
          {title ?? t("yourAction")}
        </h2>
        <p className="text-sm text-ink-muted">
          {t("atStage", { stage: label(stage.name) })}
          {view.slaDueAt ? (
            <>
              {" "}
              · {t("due")} <DateText value={view.slaDueAt} />
            </>
          ) : null}
        </p>
        {view.sla === "OVERDUE" || view.sla === "DUE_SOON" ? (
          <div>
            <StatusChip tone={slaTone(view.sla)}>{t(`sla.${view.sla}`)}</StatusChip>
          </div>
        ) : null}
      </div>
      {stage.checklist.length && forward.length ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-semibold">{t("checklist")}</legend>
          {stage.checklist.map((c) => (
            <label
              key={c.key}
              className="flex min-h-11 cursor-pointer items-start gap-3 rounded-md px-2 py-2 hover:bg-sunken"
            >
              <input
                type="checkbox"
                className="mt-1 size-5 accent-[var(--brand)]"
                checked={!!ticks[c.key]}
                onChange={(e) => setTicks((x) => ({ ...x, [c.key]: e.target.checked }))}
              />
              <span>{label(c.label)}</span>
            </label>
          ))}
        </fieldset>
      ) : null}
      {stage.requiredDocuments.length ? (
        <p className="text-sm text-ink-muted">
          {t("requiredDocs", { docs: stage.requiredDocuments.join(", ") })}
        </p>
      ) : null}
      <Field label={t("remark")} hint={t("remarkHint")}>
        <Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={3} />
      </Field>
      {actions.includes("RETURN") && stage.returnTargets.length > 1 ? (
        <Field label={t("returnTo")}>
          <Select value={returnTo} onChange={(e) => setReturnTo(e.target.value)}>
            {stage.returnTargets.map((r) => (
              <option key={r.key} value={r.key}>
                {r.name ?? r.key}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}
      {blockedReason && forward.length ? (
        <p className="rounded-md bg-sunken p-3 text-sm">{blockedReason}</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {forward.map((a) => (
          <Button
            key={a}
            type="button"
            loading={busy === a}
            disabled={!!busy || !!blockedReason || !allTicked}
            onClick={() => run(a)}
          >
            {t(`action.${a}`)}
          </Button>
        ))}
        {actions.includes("RETURN") ? (
          <Button
            type="button"
            variant="caution"
            loading={busy === "RETURN"}
            disabled={!!busy}
            onClick={() => run("RETURN")}
          >
            {t("action.RETURN")}
          </Button>
        ) : null}
        {(["HOLD", "RESUME", "WITHDRAW"] as const)
          .filter((a) => actions.includes(a))
          .map((a) => (
            <Button
              key={a}
              type="button"
              variant="outline"
              loading={busy === a}
              disabled={!!busy}
              onClick={() => run(a)}
            >
              {t(`action.${a}`)}
            </Button>
          ))}
        {actions.includes("REJECT") ? (
          <Button
            type="button"
            variant="danger"
            loading={busy === "REJECT"}
            disabled={!!busy}
            onClick={() => run("REJECT")}
          >
            {t("action.REJECT")}
          </Button>
        ) : null}
      </div>
      {forward.length && stage.checklist.length && !allTicked ? (
        <p className="text-sm text-ink-muted">{t("tickAll")}</p>
      ) : null}
      <p role="alert" className="min-h-6 text-sm text-status-bad">
        {error}
      </p>
    </section>
  );
}
