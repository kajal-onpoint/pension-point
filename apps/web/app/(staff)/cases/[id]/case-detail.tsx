"use client";

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DateText,
  Money,
  PageHeader,
  Skeleton,
  StatusChip,
} from "@pp/ui";
import { Calculator, FileCheck2, Pencil } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import {
  ActionPanel,
  Timeline,
  WorkflowProgress,
  type ActBody,
  type WorkflowView,
} from "../../../../components/workflow/workflow-view";
import { call, useApiErrorText, useResource, type ApiErrorBody } from "../../../../lib/use-api";
import { CaseForm, type CaseFormValues } from "../case-form";
import { CASE_TONE } from "../case-list";

interface CalcSummary {
  qualifying_service_years: string | null;
  half_year_units: number | null;
  pensionable_pay: string | null;
  basic_pension: string | null;
  gratuity: string | null;
  commutation_lump_sum: string | null;
  commuted_portion: string | null;
  residual_pension: string | null;
  reduction_from: string | null;
  restoration_date: string | null;
  enhanced_family_pension: string | null;
  ordinary_family_pension: string | null;
  enhanced_until: string | null;
}

interface CalcStep {
  id: string;
  label: string;
  formula: string;
  inputs: Record<string, string>;
  params: { key: string; value: unknown; revision_id: string }[];
  result: string;
  note?: string;
}

interface CaseDetailData {
  case: {
    id: string;
    caseNo: string;
    category: string;
    departmentId: string;
    departmentName: string;
    employeeNo: string | null;
    employeeName: string;
    designationName: string | null;
    gender: string | null;
    dateOfBirth: string;
    dateOfJoining: string;
    eventDate: string;
    lastPay: string | null;
    monthlyPay: string[] | null;
    commutationPct: number | null;
    commutationPaymentDate: string | null;
    deathType: string | null;
    claimantName: string | null;
    bankIfsc: string | null;
    bankAccountLast4: string | null;
    status: string;
    orders: { ppo_no?: string; gpo_no?: string; cpo_no?: string; issued_at?: string };
    source: string;
    version: number;
  };
  workflow: WorkflowView | null;
  canEdit: boolean;
  canCalculate: boolean;
  calc: {
    id: string;
    status: "OK" | "BLOCKED";
    blockedCode: string | null;
    summary: CalcSummary | null;
    steps: CalcStep[];
    flags: string[];
    engineVersion: string;
    isApproved: boolean;
    snapshotHash: string | null;
    createdAt: string;
    createdByName: string | null;
  } | null;
}

function formValues(c: CaseDetailData["case"]): Partial<CaseFormValues> {
  const pay = c.monthlyPay ?? [];
  return {
    category: c.category,
    departmentId: c.departmentId,
    employeeNo: c.employeeNo ?? "",
    employeeName: c.employeeName,
    designationName: c.designationName ?? "",
    gender: c.gender ?? "",
    dateOfBirth: c.dateOfBirth,
    dateOfJoining: c.dateOfJoining,
    eventDate: c.eventDate,
    lastPay: c.lastPay ? String(Number(c.lastPay)) : "",
    averageFrom: pay[0] && pay[0] !== c.lastPay ? String(Number(pay[0])) : "",
    commutationPct: c.commutationPct ? String(Math.round(c.commutationPct * 100)) : "",
    commutationPaymentDate: c.commutationPaymentDate ?? "",
    deathType: c.deathType ?? "IN_SERVICE",
    claimantName: c.claimantName ?? "",
    bankIfsc: c.bankIfsc ?? "",
    bankAccountLast4: c.bankAccountLast4 ?? "",
  };
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className="font-medium">{children ?? "—"}</dd>
    </div>
  );
}

/** One case: progress through the tenant's approval chain, data, calculation, actions and timeline. */
export function CaseDetail({ id }: { id: string }) {
  const t = useTranslations("wf");
  const errorText = useApiErrorText();
  const router = useRouter();
  const { data, loading, error, set, reload } = useResource<CaseDetailData>(`/cases/${id}`);
  const [editing, setEditing] = useState(false);
  const [calcBusy, setCalcBusy] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);

  if (loading && !data)
    return (
      <div className="p-4 sm:p-6">
        <Skeleton className="h-64 w-full" />
      </div>
    );
  if (error || !data) {
    return (
      <div className="flex flex-col gap-4 p-4 sm:p-6">
        <PageHeader title={t("caseTitle")} />
        <p role="alert" className="text-status-bad">
          {error?.code === "common.notFound" ? t("caseNotFound") : t("loadFailed")}
        </p>
        <Link className="underline" href="/cases/all">
          {t("allCases")}
        </Link>
      </div>
    );
  }

  const c = data.case;
  const wf = data.workflow;
  const family = c.category === "FAMILY";
  const s = data.calc?.summary;

  const act = async (body: ActBody): Promise<ApiErrorBody | null> => {
    const r = await call<CaseDetailData>(`/cases/${id}/actions`, { method: "POST", body });
    if (r.ok) {
      set(r.body);
      router.refresh();
      return null;
    }
    return r.body as ApiErrorBody;
  };

  const calculate = async () => {
    setCalcBusy(true);
    setCalcError(null);
    const r = await call<CaseDetailData>(`/cases/${id}/calculate`, { method: "POST" });
    setCalcBusy(false);
    if (r.ok) set(r.body);
    else setCalcError(errorText(r.body));
  };

  const forwardAvailable = !!wf?.availableActions.some((a) => a === "SUBMIT" || a === "APPROVE");
  const blockedReason =
    forwardAvailable && (!data.calc || data.calc.status !== "OK") ? t("calcFirst") : null;

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      <PageHeader
        eyebrow={
          <Link href="/cases/all" className="hover:underline">
            {t("casesEyebrow")} · <span className="tabular">{c.caseNo}</span>
          </Link>
        }
        title={c.employeeName}
        meta={
          <>
            <StatusChip tone={CASE_TONE[c.status] ?? "draft"}>
              {t(`caseStatus.${c.status}`)}
            </StatusChip>
            <StatusChip tone="manual">{t(`category.${c.category}`)}</StatusChip>
            {c.source === "DEMO" ? <StatusChip tone="imported">{t("demoData")}</StatusChip> : null}
          </>
        }
        actions={
          data.canEdit && !editing ? (
            <Button variant="outline" onClick={() => setEditing(true)}>
              <Pencil aria-hidden className="size-4" /> {t("editCase")}
            </Button>
          ) : null
        }
      />

      {wf ? (
        <Card>
          <CardContent className="overflow-x-auto">
            <WorkflowProgress view={wf} />
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,400px)]">
        <div className="flex min-w-0 flex-col gap-6">
          {editing ? (
            <Card>
              <CardHeader>
                <CardTitle>{t("editCase")}</CardTitle>
                <Button variant="ghost" className="ml-auto" onClick={() => setEditing(false)}>
                  {t("cancel")}
                </Button>
              </CardHeader>
              <CardContent>
                <CaseForm
                  initial={formValues(c)}
                  caseId={c.id}
                  version={c.version}
                  onSaved={() => {
                    setEditing(false);
                    void reload();
                  }}
                />
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>{t("caseDetails")}</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  <Row label={t("department")}>{c.departmentName}</Row>
                  <Row label={t("f.employeeNo")}>{c.employeeNo}</Row>
                  <Row label={t("f.designation")}>{c.designationName}</Row>
                  <Row label={t("f.dob")}>
                    <DateText value={c.dateOfBirth} />
                  </Row>
                  <Row label={t("f.doj")}>
                    <DateText value={c.dateOfJoining} />
                  </Row>
                  <Row label={family ? t("f.dateOfDeath") : t("f.dor")}>
                    <DateText value={c.eventDate} />
                  </Row>
                  <Row label={t("f.lastPay")}>
                    {c.lastPay ? <Money amount={c.lastPay} /> : null}
                  </Row>
                  {family ? (
                    <>
                      <Row label={t("f.deathType")}>
                        {c.deathType
                          ? t(c.deathType === "IN_SERVICE" ? "f.inService" : "f.afterRetirement")
                          : null}
                      </Row>
                      <Row label={t("f.claimant")}>{c.claimantName}</Row>
                    </>
                  ) : (
                    <>
                      <Row label={t("f.commutation")}>
                        {c.commutationPct ? `${Math.round(c.commutationPct * 100)}%` : t("none")}
                      </Row>
                      <Row label={t("f.commutationDate")}>
                        {c.commutationPaymentDate ? (
                          <DateText value={c.commutationPaymentDate} />
                        ) : null}
                      </Row>
                    </>
                  )}
                  <Row label={t("bank")}>
                    {c.bankIfsc || c.bankAccountLast4 ? (
                      <span className="tabular">
                        {c.bankIfsc ?? ""} {c.bankAccountLast4 ? `••${c.bankAccountLast4}` : ""}
                      </span>
                    ) : null}
                  </Row>
                </dl>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>{t("calculation")}</CardTitle>
              {data.calc ? (
                <StatusChip
                  tone={
                    data.calc.isApproved
                      ? "approved"
                      : data.calc.status === "OK"
                        ? "in-progress"
                        : "rejected"
                  }
                >
                  {data.calc.isApproved
                    ? t("calcApproved")
                    : data.calc.status === "OK"
                      ? t("calcOk")
                      : t("calcBlocked")}
                </StatusChip>
              ) : null}
              {data.canCalculate ? (
                <Button
                  className="ml-auto"
                  variant={data.calc ? "outline" : "primary"}
                  loading={calcBusy}
                  onClick={calculate}
                >
                  <Calculator aria-hidden className="size-4" />{" "}
                  {data.calc ? t("recalculate") : t("calculate")}
                </Button>
              ) : null}
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {calcError ? (
                <p role="alert" className="text-status-bad">
                  {calcError}
                </p>
              ) : null}
              {!data.calc ? <p className="text-ink-muted">{t("noCalc")}</p> : null}
              {data.calc?.status === "BLOCKED" ? (
                <p className="rounded-md bg-sunken p-3">
                  {t("calcBlockedWhy", { code: data.calc.blockedCode ?? "?" })}
                </p>
              ) : null}
              {s ? (
                <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  <Row label={t("calc.qualifying")}>
                    {s.qualifying_service_years
                      ? t("calc.years", { n: s.qualifying_service_years })
                      : null}
                  </Row>
                  <Row label={t("calc.pensionablePay")}>
                    {s.pensionable_pay ? <Money amount={s.pensionable_pay} /> : null}
                  </Row>
                  {family ? (
                    <>
                      <Row label={t("calc.enhancedFamily")}>
                        {s.enhanced_family_pension ? (
                          <Money amount={s.enhanced_family_pension} />
                        ) : null}
                      </Row>
                      <Row label={t("calc.ordinaryFamily")}>
                        {s.ordinary_family_pension ? (
                          <Money amount={s.ordinary_family_pension} />
                        ) : null}
                      </Row>
                      <Row label={t("calc.enhancedUntil")}>
                        {s.enhanced_until ? <DateText value={s.enhanced_until} /> : null}
                      </Row>
                    </>
                  ) : (
                    <>
                      <Row label={t("calc.basicPension")}>
                        {s.basic_pension ? <Money amount={s.basic_pension} /> : null}
                      </Row>
                      <Row label={t("calc.commutedPortion")}>
                        {s.commuted_portion ? <Money amount={s.commuted_portion} /> : null}
                      </Row>
                      <Row label={t("calc.residual")}>
                        {s.residual_pension ? <Money amount={s.residual_pension} /> : null}
                      </Row>
                      <Row label={t("calc.lumpSum")}>
                        {s.commutation_lump_sum ? <Money amount={s.commutation_lump_sum} /> : null}
                      </Row>
                      <Row label={t("calc.restoration")}>
                        {s.restoration_date ? <DateText value={s.restoration_date} /> : null}
                      </Row>
                    </>
                  )}
                  <Row label={t("calc.gratuity")}>
                    {s.gratuity ? <Money amount={s.gratuity} /> : null}
                  </Row>
                </dl>
              ) : null}
              {data.calc ? (
                <p className="text-sm text-ink-muted">
                  {t("calcRunBy", {
                    name: data.calc.createdByName ?? t("system"),
                    engine: data.calc.engineVersion,
                  })}{" "}
                  <DateText value={data.calc.createdAt} />
                  {data.calc.snapshotHash
                    ? ` · ${t("snapshot")} ${data.calc.snapshotHash.slice(0, 12)}…`
                    : ""}
                </p>
              ) : null}
              {data.calc?.steps.length ? (
                <details className="rounded-md border border-line">
                  <summary className="min-h-11 cursor-pointer px-3 py-2 font-semibold">
                    {t("calcSteps", { count: data.calc.steps.length })}
                  </summary>
                  <ol className="flex flex-col divide-y divide-line">
                    {data.calc.steps.map((st) => (
                      <li key={st.id} className="flex flex-col gap-1 px-3 py-2 text-sm">
                        <p className="font-semibold">{st.label}</p>
                        <p className="font-mono text-ink-muted">{st.formula}</p>
                        {st.params.length ? (
                          <p className="text-ink-muted">
                            {t("calcParams")}:{" "}
                            {st.params.map((p) => `${p.key} = ${String(p.value)}`).join("; ")}
                          </p>
                        ) : null}
                        <p>
                          {t("calcResult")}:{" "}
                          <span className="tabular font-semibold">{st.result}</span>
                        </p>
                        {st.note ? <p className="text-ink-muted">{st.note}</p> : null}
                      </li>
                    ))}
                  </ol>
                </details>
              ) : null}
            </CardContent>
          </Card>

          {wf ? (
            <Card>
              <CardHeader>
                <CardTitle>{t("timeline")}</CardTitle>
              </CardHeader>
              <CardContent>
                <Timeline view={wf} />
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="flex flex-col gap-6">
          {wf ? (
            <ActionPanel key={wf.version} view={wf} onAct={act} blockedReason={blockedReason} />
          ) : null}
          {c.orders.ppo_no || c.orders.gpo_no || c.orders.cpo_no ? (
            <Card>
              <CardHeader>
                <FileCheck2 aria-hidden className="size-5 text-status-ok" />
                <CardTitle>{t("ordersIssued")}</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="flex flex-col gap-3">
                  {c.orders.ppo_no ? (
                    <Row label={t("ppo")}>
                      <span className="tabular">{c.orders.ppo_no}</span>
                    </Row>
                  ) : null}
                  {c.orders.gpo_no ? (
                    <Row label={t("gpo")}>
                      <span className="tabular">{c.orders.gpo_no}</span>
                    </Row>
                  ) : null}
                  {c.orders.cpo_no ? (
                    <Row label={t("cpo")}>
                      <span className="tabular">{c.orders.cpo_no}</span>
                    </Row>
                  ) : null}
                  {c.orders.issued_at ? (
                    <Row label={t("issuedOn")}>
                      <DateText value={c.orders.issued_at} />
                    </Row>
                  ) : null}
                </dl>
                <p className="mt-3 text-sm text-ink-muted">{t("ordersDraftNote")}</p>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
