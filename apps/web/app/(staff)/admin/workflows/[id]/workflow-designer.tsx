"use client";

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  Input,
  PageHeader,
  Select,
  StatusChip,
  Textarea,
} from "@pp/ui";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Notice, ReasonDialog, useAdmin, useErrorText, useResource } from "../../admin-kit";
import type { DefinitionSummary } from "../workflow-list";

interface Label {
  en: string;
  mr?: string;
}

type Assignee =
  | { type: "DESIGNATION"; designations: string[]; scope?: string; departments?: string[] }
  | { type: "ROLE"; roles: string[]; scope?: string; departments?: string[] }
  | { type: "USER"; userIds: string[] }
  | { type: "SYSTEM" };

interface Stage {
  key: string;
  name: Label;
  assignee: Assignee;
  actions: string[];
  returnTargets?: string[];
  checklist?: { key: string; label: Label }[];
  requiredDocuments?: string[];
  slaDays?: number | null;
  dueDay?: number | null;
  condition?: unknown;
  onApprove?: string[];
  [extra: string]: unknown;
}

interface Definition {
  processType: string;
  version?: number;
  name?: Label;
  stages: Stage[];
  [extra: string]: unknown;
}

interface DefinitionDetail extends DefinitionSummary {
  definition: Definition;
  issues: { stage: string; message: string }[];
}

interface Meta {
  designations: { code: string; name_en: string }[];
  roles: { code: string; name_en: string }[];
  departments: { id: string; code: string; name_en: string }[];
  actions: string[];
  hooks: string[];
}

interface Simulation {
  stages: {
    key: string;
    name: Label;
    applies: boolean;
    eligible: { userId: string; name: string }[];
    unassigned: boolean;
    system: boolean;
    slaDays: number | null;
    dueDay: number | null;
  }[];
  totalSlaDays: number;
  unassignedStages: string[];
  issues: { stage: string; message: string }[];
}

const CONDITION_EXAMPLE = '{">": [{"var": "calc.gratuity"}, 1000000]}';

const SCOPES = ["ALL", "SAME_DEPARTMENT_AS_CASE", "SAME_WARD_AS_CASE"] as const;

function slug(s: string, max: number): string {
  const x = s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, max);
  return /^[a-z]/.test(x) ? x : `c_${x}`.slice(0, max);
}

function uniqueKey(base: string, taken: string[]): string {
  let k = base || "STAGE";
  let i = 2;
  while (taken.includes(k)) k = `${base}_${i++}`;
  return k;
}

function toggle(list: string[] | undefined, v: string, on: boolean): string[] {
  const s = new Set(list ?? []);
  if (on) s.add(v);
  else s.delete(v);
  return [...s];
}

function CheckboxGrid({
  legend,
  options,
  value,
  onChange,
  disabled,
}: {
  legend: string;
  options: { value: string; label: string }[];
  value: string[];
  onChange: (v: string[]) => void;
  disabled: boolean;
}) {
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="mb-1 text-sm font-semibold">{legend}</legend>
      <div className="grid gap-x-4 sm:grid-cols-2">
        {options.map((o) => (
          <label key={o.value} className="flex min-h-11 cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              className="size-5 accent-[var(--brand)]"
              disabled={disabled}
              checked={value.includes(o.value)}
              onChange={(e) => onChange(toggle(value, o.value, e.target.checked))}
            />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Tenant admin workflow designer (story 1.5): edit a draft's stages, simulate, publish with maker-checker. */
export function WorkflowDesigner({ id }: { id: string }) {
  const t = useTranslations("wfAdmin");
  const tw = useTranslations("wf");
  const router = useRouter();
  const { can, call } = useAdmin();
  const errorText = useErrorText();
  const detail = useResource<DefinitionDetail>(`/workflow-definitions/${id}`);
  const meta = useResource<Meta>("/workflow-definitions/meta");
  const [def, setDef] = useState<Definition | null>(null);
  const [version, setVersion] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [open, setOpen] = useState<number | null>(0);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [issues, setIssues] = useState<{ stage: string; message: string }[]>([]);
  const [sim, setSim] = useState<Simulation | null>(null);
  const [simDept, setSimDept] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [conditionText, setConditionText] = useState<Record<number, string>>({});

  useEffect(() => {
    if (detail.data) {
      setDef(structuredClone(detail.data.definition));
      setVersion(detail.data.version);
      setIssues(detail.data.issues);
      setDirty(false);
      setConditionText({});
    }
  }, [detail.data]);

  useEffect(() => {
    const first = meta.data?.departments[0];
    if (first) setSimDept((v) => v || first.id);
  }, [meta.data]);

  const d = detail.data;
  const m = meta.data;
  if (!d || !def || !m) {
    return <p className="text-ink-muted">{detail.error ? t("loadFailed") : t("loading")}</p>;
  }

  const editable = d.status === "DRAFT" && can("config.workflow.edit");
  const canPublish = d.status === "DRAFT" && can("config.workflow.publish");
  const desigName = (c: string) => m.designations.find((x) => x.code === c)?.name_en ?? c;

  const update = (fn: (draft: Definition) => void) => {
    setDef((prev) => {
      if (!prev) return prev;
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
    setDirty(true);
    setSim(null);
  };
  const updateStage = (i: number, fn: (s: Stage) => void) => update((x) => fn(x.stages[i]!));

  /** Applies the advanced condition text boxes; returns false if one is not valid JSON. */
  const withConditions = (): Definition | null => {
    const next = structuredClone(def);
    for (const [k, text] of Object.entries(conditionText)) {
      const s = next.stages[Number(k)];
      if (!s) continue;
      if (!text.trim()) delete s.condition;
      else {
        try {
          s.condition = JSON.parse(text);
        } catch {
          setNotice({ kind: "error", text: t("conditionInvalid", { stage: s.name.en }) });
          return null;
        }
      }
    }
    return next;
  };

  const save = async () => {
    const body = withConditions();
    if (!body) return;
    setBusy("save");
    setNotice(null);
    const r = await call<DefinitionDetail>(`/workflow-definitions/${id}`, {
      method: "PUT",
      body: { definition: body, version },
    });
    setBusy(null);
    if (r.ok) {
      setVersion(r.body.version);
      setIssues(r.body.issues);
      setDef(structuredClone(r.body.definition));
      setDirty(false);
      setConditionText({});
      setNotice({
        kind: "ok",
        text: r.body.issues.length
          ? t("savedWithIssues", { count: r.body.issues.length })
          : t("saved"),
      });
    } else setNotice({ kind: "error", text: errorText(r.body) });
  };

  const simulate = async () => {
    const body = withConditions();
    if (!body) return;
    setBusy("sim");
    setNotice(null);
    const r = await call<Simulation>("/workflow-definitions/simulate", {
      method: "POST",
      body: { definition: body, departmentId: simDept || null },
    });
    setBusy(null);
    if (r.ok) {
      setSim(r.body);
      setIssues(r.body.issues);
    } else setNotice({ kind: "error", text: errorText(r.body) });
  };

  const discard = async () => {
    setBusy("discard");
    const r = await call(`/workflow-definitions/${id}/discard`, { method: "POST" });
    setBusy(null);
    if (r.ok) router.push("/admin/workflows");
    else setNotice({ kind: "error", text: errorText(r.body) });
  };

  const addStage = () =>
    update((x) => {
      const key = uniqueKey(
        "NEW_STAGE",
        x.stages.map((s) => s.key),
      );
      x.stages.push({
        key,
        name: { en: t("newStageName") },
        assignee: { type: "DESIGNATION", designations: [], scope: "ALL" },
        actions: ["APPROVE", "RETURN"],
        returnTargets: x.stages.length ? [x.stages[0]!.key] : [],
        checklist: [],
        slaDays: 3,
      });
      setOpen(x.stages.length - 1);
    });

  const move = (i: number, dir: -1 | 1) =>
    update((x) => {
      const j = i + dir;
      if (j < 0 || j >= x.stages.length) return;
      [x.stages[i], x.stages[j]] = [x.stages[j]!, x.stages[i]!];
      setOpen(j);
    });

  const remove = (i: number) =>
    update((x) => {
      const [gone] = x.stages.splice(i, 1);
      for (const s of x.stages)
        if (s.returnTargets) s.returnTargets = s.returnTargets.filter((k) => k !== gone?.key);
      setOpen(null);
    });

  const issuesFor = (key: string) => issues.filter((i) => i.stage === key);
  const processName = t.has(`process.${d.processType}`)
    ? t(`process.${d.processType}`)
    : d.processType;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={
          <Link href="/admin/workflows" className="hover:underline">
            {t("title")}
          </Link>
        }
        title={`${processName} · v${d.defVersion}`}
        meta={
          <>
            <StatusChip
              tone={
                d.status === "PUBLISHED" ? "approved" : d.status === "DRAFT" ? "returned" : "draft"
              }
            >
              {t(`status.${d.status}`)}
            </StatusChip>
            {d.makerName ? (
              <span className="text-sm text-ink-muted">
                {t("preparedBy", { name: d.makerName })}
              </span>
            ) : null}
            {d.checkerName ? (
              <span className="text-sm text-ink-muted">
                {t("approvedBy", { name: d.checkerName })}
              </span>
            ) : null}
          </>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            {editable ? (
              <Button
                loading={busy === "save"}
                disabled={!dirty && !Object.keys(conditionText).length}
                onClick={save}
              >
                {t("saveDraft")}
              </Button>
            ) : null}
            {canPublish ? (
              <Button
                variant="secondary"
                disabled={dirty || issues.length > 0}
                onClick={() => setPublishOpen(true)}
              >
                {t("publish")}
              </Button>
            ) : null}
            {editable ? (
              <Button variant="ghost" loading={busy === "discard"} onClick={discard}>
                {t("discard")}
              </Button>
            ) : null}
          </div>
        }
      />
      <p className="max-w-3xl text-ink-muted">
        {d.status === "DRAFT" ? t("draftIntro") : t("readOnlyIntro")}
      </p>
      {notice ? <Notice kind={notice.kind}>{notice.text}</Notice> : null}
      {canPublish && dirty ? (
        <p className="text-sm text-ink-muted">{t("saveBeforePublish")}</p>
      ) : null}
      {issues.length ? (
        <div role="alert" className="rounded-md border border-status-bad bg-surface p-3">
          <p className="font-semibold text-status-bad">
            {t("issuesTitle", { count: issues.length })}
          </p>
          <ul className="list-disc pl-5 text-sm">
            {issues.map((i, n) => (
              <li key={n}>
                {i.stage ? `${i.stage}: ` : ""}
                {i.message}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <ol className="flex flex-col gap-3">
        {def.stages.map((s, i) => {
          const isOpen = open === i;
          const a = s.assignee;
          const earlier = def.stages.slice(0, i);
          const stageIssues = issuesFor(s.key);
          return (
            <li key={`${s.key}-${i}`}>
              <Card className={stageIssues.length ? "border-status-bad" : undefined}>
                <CardHeader>
                  <span className="flex size-8 items-center justify-center rounded-full bg-sunken font-semibold tabular">
                    {i + 1}
                  </span>
                  <button
                    type="button"
                    className="flex min-h-11 flex-1 flex-col items-start text-left"
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? null : i)}
                  >
                    <span className="font-semibold">{s.name.en}</span>
                    <span className="text-sm text-ink-muted">
                      {a.type === "DESIGNATION"
                        ? a.designations.map(desigName).join(", ") || t("noAssignee")
                        : a.type === "ROLE"
                          ? a.roles.join(", ")
                          : a.type === "SYSTEM"
                            ? t("systemStage")
                            : t("namedUsers")}
                      {s.slaDays
                        ? ` · ${t("slaDaysShort", { n: s.slaDays })}`
                        : s.dueDay
                          ? ` · ${t("dueDayShort", { n: s.dueDay })}`
                          : ""}
                      {s.condition ? ` · ${t("conditional")}` : ""}
                    </span>
                  </button>
                  {editable ? (
                    <span className="flex gap-1">
                      <Button
                        variant="ghost"
                        aria-label={t("moveUp")}
                        disabled={i === 0}
                        onClick={() => move(i, -1)}
                      >
                        <ArrowUp aria-hidden className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        aria-label={t("moveDown")}
                        disabled={i === def.stages.length - 1}
                        onClick={() => move(i, 1)}
                      >
                        <ArrowDown aria-hidden className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        aria-label={t("removeStage")}
                        disabled={def.stages.length === 1}
                        onClick={() => remove(i)}
                      >
                        <Trash2 aria-hidden className="size-4" />
                      </Button>
                    </span>
                  ) : null}
                </CardHeader>
                {isOpen ? (
                  <CardContent className="flex flex-col gap-5">
                    {stageIssues.length ? (
                      <ul className="text-sm text-status-bad">
                        {stageIssues.map((x, n) => (
                          <li key={n}>{x.message}</li>
                        ))}
                      </ul>
                    ) : null}
                    <div className="grid gap-4 sm:grid-cols-3">
                      <Field label={t("stageName")} id={`st-${i}-name`}>
                        <Input
                          disabled={!editable}
                          value={s.name.en}
                          onChange={(e) => updateStage(i, (x) => void (x.name.en = e.target.value))}
                        />
                      </Field>
                      <Field label={t("stageNameMr")} id={`st-${i}-mr`}>
                        <Input
                          disabled={!editable}
                          lang="mr"
                          value={s.name.mr ?? ""}
                          onChange={(e) => updateStage(i, (x) => void (x.name.mr = e.target.value))}
                        />
                      </Field>
                      <Field label={t("stageKey")} id={`st-${i}-key`} hint={t("stageKeyHint")}>
                        <Input
                          disabled={!editable}
                          value={s.key}
                          onChange={(e) => {
                            const nk = e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, "");
                            update((x) => {
                              const old = x.stages[i]!.key;
                              x.stages[i]!.key = nk;
                              for (const st of x.stages)
                                if (st.returnTargets)
                                  st.returnTargets = st.returnTargets.map((k) =>
                                    k === old ? nk : k,
                                  );
                            });
                          }}
                        />
                      </Field>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label={t("assignedBy")} id={`st-${i}-atype`}>
                        <Select
                          disabled={!editable}
                          value={a.type}
                          onChange={(e) =>
                            updateStage(i, (x) => {
                              const v = e.target.value;
                              x.assignee =
                                v === "SYSTEM"
                                  ? { type: "SYSTEM" }
                                  : v === "ROLE"
                                    ? { type: "ROLE", roles: [], scope: "ALL" }
                                    : { type: "DESIGNATION", designations: [], scope: "ALL" };
                            })
                          }
                        >
                          <option value="DESIGNATION">{t("byDesignation")}</option>
                          <option value="ROLE">{t("byRole")}</option>
                          <option value="SYSTEM">{t("bySystem")}</option>
                          {a.type === "USER" ? (
                            <option value="USER">{t("namedUsers")}</option>
                          ) : null}
                        </Select>
                      </Field>
                      {a.type === "DESIGNATION" || a.type === "ROLE" ? (
                        <Field label={t("scope")} id={`st-${i}-scope`} hint={t("scopeHint")}>
                          <Select
                            disabled={!editable}
                            value={a.scope ?? "ALL"}
                            onChange={(e) =>
                              updateStage(
                                i,
                                (x) =>
                                  void ((x.assignee as { scope?: string }).scope = e.target.value),
                              )
                            }
                          >
                            {SCOPES.map((sc) => (
                              <option key={sc} value={sc}>
                                {t(`scope_.${sc}`)}
                              </option>
                            ))}
                          </Select>
                        </Field>
                      ) : null}
                    </div>
                    {a.type === "DESIGNATION" ? (
                      <CheckboxGrid
                        legend={t("designations")}
                        disabled={!editable}
                        options={m.designations.map((x) => ({ value: x.code, label: x.name_en }))}
                        value={a.designations}
                        onChange={(v) =>
                          updateStage(
                            i,
                            (x) =>
                              void ((x.assignee as { designations: string[] }).designations = v),
                          )
                        }
                      />
                    ) : null}
                    {a.type === "ROLE" ? (
                      <CheckboxGrid
                        legend={t("roles")}
                        disabled={!editable}
                        options={m.roles.map((x) => ({ value: x.code, label: x.name_en }))}
                        value={a.roles}
                        onChange={(v) =>
                          updateStage(
                            i,
                            (x) => void ((x.assignee as { roles: string[] }).roles = v),
                          )
                        }
                      />
                    ) : null}

                    <CheckboxGrid
                      legend={t("actions")}
                      disabled={!editable}
                      options={m.actions.map((x) => ({ value: x, label: tw(`action.${x}`) }))}
                      value={s.actions}
                      onChange={(v) => updateStage(i, (x) => void (x.actions = v))}
                    />
                    {s.actions.includes("RETURN") && earlier.length ? (
                      <CheckboxGrid
                        legend={t("returnTargets")}
                        disabled={!editable}
                        options={earlier.map((x) => ({ value: x.key, label: x.name.en }))}
                        value={s.returnTargets ?? []}
                        onChange={(v) => updateStage(i, (x) => void (x.returnTargets = v))}
                      />
                    ) : null}

                    <fieldset className="flex flex-col gap-2">
                      <legend className="mb-1 text-sm font-semibold">{t("checklist")}</legend>
                      {(s.checklist ?? []).map((c, ci) => (
                        <div key={ci} className="flex items-center gap-2">
                          <Input
                            aria-label={t("checklistItem", { n: ci + 1 })}
                            disabled={!editable}
                            value={c.label.en}
                            onChange={(e) =>
                              updateStage(i, (x) => {
                                const item = x.checklist![ci]!;
                                item.label.en = e.target.value;
                                const taken = x
                                  .checklist!.filter((_, n) => n !== ci)
                                  .map((y) => y.key);
                                const base = slug(e.target.value, 50) || "item";
                                item.key = taken.includes(base) ? `${base}_${ci + 1}` : base;
                              })
                            }
                          />
                          {editable ? (
                            <Button
                              variant="ghost"
                              aria-label={t("removeItem")}
                              onClick={() => updateStage(i, (x) => void x.checklist!.splice(ci, 1))}
                            >
                              <Trash2 aria-hidden className="size-4" />
                            </Button>
                          ) : null}
                        </div>
                      ))}
                      {editable ? (
                        <div>
                          <Button
                            variant="outline"
                            onClick={() =>
                              updateStage(i, (x) => {
                                const list = (x.checklist ??= []);
                                list.push({ key: `item_${list.length + 1}`, label: { en: "" } });
                              })
                            }
                          >
                            <Plus aria-hidden className="size-4" /> {t("addItem")}
                          </Button>
                        </div>
                      ) : null}
                      {!(s.checklist ?? []).length && !editable ? (
                        <p className="text-sm text-ink-muted">{t("noChecklist")}</p>
                      ) : null}
                    </fieldset>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label={t("slaDays")} id={`st-${i}-sla`} hint={t("slaDaysHint")}>
                        <Input
                          disabled={!editable}
                          inputMode="numeric"
                          value={s.slaDays ?? ""}
                          onChange={(e) =>
                            updateStage(
                              i,
                              (x) =>
                                void (x.slaDays = e.target.value
                                  ? Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1)
                                  : null),
                            )
                          }
                        />
                      </Field>
                      <Field label={t("dueDay")} id={`st-${i}-due`} hint={t("dueDayHint")}>
                        <Input
                          disabled={!editable}
                          inputMode="numeric"
                          value={s.dueDay ?? ""}
                          onChange={(e) =>
                            updateStage(
                              i,
                              (x) =>
                                void (x.dueDay = e.target.value
                                  ? Math.min(
                                      31,
                                      Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1),
                                    )
                                  : null),
                            )
                          }
                        />
                      </Field>
                    </div>

                    <CheckboxGrid
                      legend={t("onApprove")}
                      disabled={!editable}
                      options={m.hooks.map((h) => ({ value: h, label: tw(`hook.${h}`) }))}
                      value={s.onApprove ?? []}
                      onChange={(v) => updateStage(i, (x) => void (x.onApprove = v))}
                    />

                    <Field
                      label={t("condition")}
                      id={`st-${i}-cond`}
                      hint={t("conditionHint", { example: CONDITION_EXAMPLE })}
                    >
                      <Textarea
                        disabled={!editable}
                        rows={3}
                        className="font-mono text-sm"
                        value={conditionText[i] ?? (s.condition ? JSON.stringify(s.condition) : "")}
                        onChange={(e) => {
                          setConditionText((c) => ({ ...c, [i]: e.target.value }));
                          setDirty(true);
                        }}
                      />
                    </Field>
                  </CardContent>
                ) : null}
              </Card>
            </li>
          );
        })}
      </ol>
      {editable ? (
        <div>
          <Button variant="outline" onClick={addStage}>
            <Plus aria-hidden className="size-4" /> {t("addStage")}
          </Button>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>{t("simulateTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-sm text-ink-muted">{t("simulateIntro")}</p>
          <div className="flex flex-wrap items-end gap-3">
            <Field label={t("sampleDepartment")} id="sim-dept">
              <Select value={simDept} onChange={(e) => setSimDept(e.target.value)}>
                <option value="">{t("anyDepartment")}</option>
                {m.departments.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name_en}
                  </option>
                ))}
              </Select>
            </Field>
            <Button variant="outline" loading={busy === "sim"} onClick={simulate}>
              {t("simulate")}
            </Button>
          </div>
          {sim ? (
            <>
              <p className="font-semibold">
                {t("simTotal", { days: sim.totalSlaDays })}
                {sim.unassignedStages.length
                  ? ` · ${t("simUnassigned", { count: sim.unassignedStages.length })}`
                  : ""}
              </p>
              <ol className="flex flex-col divide-y divide-line rounded-md border border-line">
                {sim.stages.map((st, n) => (
                  <li
                    key={st.key}
                    className="flex flex-col gap-1 px-3 py-2 sm:flex-row sm:items-center sm:gap-3"
                  >
                    <span className="font-semibold">
                      {n + 1}. {st.name.en}
                    </span>
                    {!st.applies ? <StatusChip tone="draft">{t("simSkipped")}</StatusChip> : null}
                    {st.applies && st.unassigned ? (
                      <StatusChip tone="overdue">{t("simNobody")}</StatusChip>
                    ) : null}
                    <span className="text-sm text-ink-muted">
                      {st.system ? t("systemStage") : st.eligible.map((u) => u.name).join(", ")}
                    </span>
                  </li>
                ))}
              </ol>
            </>
          ) : null}
        </CardContent>
      </Card>

      <ReasonDialog
        open={publishOpen}
        onOpenChange={setPublishOpen}
        title={t("publishTitle")}
        description={t("publishDescription")}
        confirmLabel={t("publish")}
        onConfirm={async (reason) => {
          const r = await call<DefinitionDetail>(`/workflow-definitions/${id}/publish`, {
            method: "POST",
            body: { reason },
          });
          if (r.ok) {
            setNotice({ kind: "ok", text: t("publishedNotice", { v: r.body.defVersion }) });
            void detail.reload();
          }
          return r;
        }}
      />
    </div>
  );
}
