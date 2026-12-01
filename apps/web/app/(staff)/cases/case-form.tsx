"use client";

import { Button, ErrorSummary, Field, Input, Select } from "@pp/ui";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { call, useApiErrorText, useResource, type ApiErrorBody } from "../../../lib/use-api";

export interface CaseFormValues {
  category: string;
  departmentId: string;
  employeeNo: string;
  employeeName: string;
  designationName: string;
  gender: string;
  dateOfBirth: string;
  dateOfJoining: string;
  eventDate: string;
  lastPay: string;
  averageFrom: string;
  commutationPct: string;
  commutationPaymentDate: string;
  deathType: string;
  claimantName: string;
  bankIfsc: string;
  bankAccountLast4: string;
}

const EMPTY: CaseFormValues = {
  category: "SUPERANNUATION",
  departmentId: "",
  employeeNo: "",
  employeeName: "",
  designationName: "",
  gender: "",
  dateOfBirth: "",
  dateOfJoining: "",
  eventDate: "",
  lastPay: "",
  averageFrom: "",
  commutationPct: "40",
  commutationPaymentDate: "",
  deathType: "IN_SERVICE",
  claimantName: "",
  bankIfsc: "",
  bankAccountLast4: "",
};

/** API body from the form. Pay history: five months at the earlier pay, five at the last pay. */
function toBody(v: CaseFormValues) {
  const last = Number(v.lastPay);
  const earlier = v.averageFrom ? Number(v.averageFrom) : last;
  const family = v.category === "FAMILY";
  return {
    category: v.category,
    departmentId: v.departmentId,
    employeeNo: v.employeeNo || null,
    employeeName: v.employeeName,
    designationName: v.designationName || null,
    gender: v.gender || null,
    dateOfBirth: v.dateOfBirth,
    dateOfJoining: v.dateOfJoining,
    eventDate: v.eventDate,
    lastPay: last,
    monthlyPay: [earlier, earlier, earlier, earlier, earlier, last, last, last, last, last],
    commutationPct:
      !family && v.commutationPct && Number(v.commutationPct) > 0
        ? Number(v.commutationPct) / 100
        : null,
    commutationPaymentDate: !family && v.commutationPaymentDate ? v.commutationPaymentDate : null,
    deathType: family ? v.deathType : null,
    claimantName: family ? v.claimantName || null : null,
    bankIfsc: v.bankIfsc ? v.bankIfsc.toUpperCase() : null,
    bankAccountLast4: v.bankAccountLast4 || null,
  };
}

export function CaseForm({
  initial,
  caseId,
  version,
  onSaved,
}: {
  initial?: Partial<CaseFormValues>;
  caseId?: string;
  version?: number;
  onSaved?: () => void;
}) {
  const t = useTranslations("wf");
  const router = useRouter();
  const errorText = useApiErrorText();
  const opts = useResource<{
    departments: { id: string; name_en: string }[];
    categories: string[];
  }>("/cases/form-options");
  const [v, setV] = useState<CaseFormValues>({ ...EMPTY, ...initial });
  const [errors, setErrors] = useState<{ id: string; message: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof CaseFormValues) => (e: { target: { value: string } }) =>
    setV((x) => ({ ...x, [k]: e.target.value }));
  const family = v.category === "FAMILY";
  const departments = opts.data?.departments ?? [];
  if (!v.departmentId && departments.length === 1)
    setV((x) => ({ ...x, departmentId: departments[0]!.id }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const missing: { id: string; message: string }[] = [];
    const need: [keyof CaseFormValues, string][] = [
      ["departmentId", t("f.department")],
      ["employeeName", t("f.employeeName")],
      ["dateOfBirth", t("f.dob")],
      ["dateOfJoining", t("f.doj")],
      ["eventDate", family ? t("f.dateOfDeath") : t("f.dor")],
      ["lastPay", t("f.lastPay")],
    ];
    for (const [k, l] of need)
      if (!v[k]) missing.push({ id: `f-${k}`, message: t("f.required", { field: l }) });
    setErrors(missing);
    if (missing.length) return;
    setBusy(true);
    const body = toBody(v);
    const r = caseId
      ? await call<{ id: string }>(`/cases/${caseId}`, {
          method: "PUT",
          body: { data: body, version },
        })
      : await call<{ id: string }>("/cases", { method: "POST", body });
    setBusy(false);
    if (!r.ok) {
      const b = r.body as ApiErrorBody;
      setErrors(
        b.details?.fields?.map((f) => ({
          id: `f-${f.path}`,
          message: `${f.path}: ${f.message}`,
        })) ?? [{ id: "f-employeeName", message: errorText(b) }],
      );
      return;
    }
    if (caseId) onSaved?.();
    else router.push(`/cases/${r.body.id}`);
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      {errors.length ? (
        <ErrorSummary
          title={t("f.fix")}
          errors={errors.map((x) => ({ fieldId: x.id, message: x.message }))}
        />
      ) : null}
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-lg font-semibold">{t("f.caseSection")}</legend>
        <Field label={t("f.category")} id="f-category">
          <Select value={v.category} onChange={set("category")}>
            {(opts.data?.categories ?? ["SUPERANNUATION"]).map((c) => (
              <option key={c} value={c}>
                {t(`category.${c}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("f.department")} id="f-departmentId" required>
          <Select value={v.departmentId} onChange={set("departmentId")}>
            <option value="">{t("f.choose")}</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name_en}
              </option>
            ))}
          </Select>
        </Field>
      </fieldset>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-lg font-semibold">{t("f.employeeSection")}</legend>
        <Field label={t("f.employeeName")} id="f-employeeName" required hint={t("f.syntheticHint")}>
          <Input value={v.employeeName} onChange={set("employeeName")} autoComplete="off" />
        </Field>
        <Field label={t("f.employeeNo")} id="f-employeeNo">
          <Input value={v.employeeNo} onChange={set("employeeNo")} />
        </Field>
        <Field label={t("f.designation")} id="f-designationName">
          <Input value={v.designationName} onChange={set("designationName")} />
        </Field>
        <Field label={t("f.gender")} id="f-gender">
          <Select value={v.gender} onChange={set("gender")}>
            <option value="">{t("f.choose")}</option>
            <option value="F">{t("f.female")}</option>
            <option value="M">{t("f.male")}</option>
            <option value="O">{t("f.other")}</option>
          </Select>
        </Field>
        <Field label={t("f.dob")} id="f-dateOfBirth" required>
          <Input type="date" value={v.dateOfBirth} onChange={set("dateOfBirth")} />
        </Field>
        <Field label={t("f.doj")} id="f-dateOfJoining" required>
          <Input type="date" value={v.dateOfJoining} onChange={set("dateOfJoining")} />
        </Field>
        <Field
          label={family ? t("f.dateOfDeath") : t("f.dor")}
          id="f-eventDate"
          required
          hint={t("f.eventHint")}
        >
          <Input type="date" value={v.eventDate} onChange={set("eventDate")} />
        </Field>
      </fieldset>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-lg font-semibold">{t("f.paySection")}</legend>
        <Field label={t("f.lastPay")} id="f-lastPay" required hint={t("f.rupees")}>
          <Input inputMode="numeric" value={v.lastPay} onChange={set("lastPay")} />
        </Field>
        <Field label={t("f.earlierPay")} id="f-averageFrom" hint={t("f.earlierPayHint")}>
          <Input inputMode="numeric" value={v.averageFrom} onChange={set("averageFrom")} />
        </Field>
        {family ? (
          <>
            <Field label={t("f.deathType")} id="f-deathType">
              <Select value={v.deathType} onChange={set("deathType")}>
                <option value="IN_SERVICE">{t("f.inService")}</option>
                <option value="AFTER_RETIREMENT">{t("f.afterRetirement")}</option>
              </Select>
            </Field>
            <Field label={t("f.claimant")} id="f-claimantName">
              <Input value={v.claimantName} onChange={set("claimantName")} />
            </Field>
          </>
        ) : (
          <>
            <Field label={t("f.commutation")} id="f-commutationPct" hint={t("f.commutationHint")}>
              <Input
                inputMode="decimal"
                value={v.commutationPct}
                onChange={set("commutationPct")}
              />
            </Field>
            <Field label={t("f.commutationDate")} id="f-commutationPaymentDate">
              <Input
                type="date"
                value={v.commutationPaymentDate}
                onChange={set("commutationPaymentDate")}
              />
            </Field>
          </>
        )}
      </fieldset>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-lg font-semibold">{t("f.bankSection")}</legend>
        <Field label={t("f.ifsc")} id="f-bankIfsc">
          <Input value={v.bankIfsc} onChange={set("bankIfsc")} />
        </Field>
        <Field label={t("f.last4")} id="f-bankAccountLast4" hint={t("f.last4Hint")}>
          <Input
            inputMode="numeric"
            maxLength={4}
            value={v.bankAccountLast4}
            onChange={set("bankAccountLast4")}
          />
        </Field>
      </fieldset>
      <div className="flex gap-2">
        <Button type="submit" loading={busy}>
          {caseId ? t("f.save") : t("f.create")}
        </Button>
      </div>
    </form>
  );
}
