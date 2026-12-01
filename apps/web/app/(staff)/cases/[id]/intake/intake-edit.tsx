"use client";

import { PageHeader, Skeleton } from "@pp/ui";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useApiErrorText, useResource } from "../../../../../lib/use-api";
import { IntakeWizard, type LoadedCase } from "../../intake/intake-wizard";

/** Full intake of an existing case, opened at a step. */
export function IntakeEdit({ id, step }: { id: string; step?: string }) {
  const t = useTranslations("wf");
  const ti = useTranslations("intake");
  const errorText = useApiErrorText();
  const { data, loading, error } = useResource<LoadedCase>(`/cases/${id}`);
  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      <PageHeader
        eyebrow={
          <Link href={`/cases/${id}`} className="hover:underline">
            {t("casesEyebrow")} · <span className="tabular">{data?.case.caseNo ?? ""}</span>
          </Link>
        }
        title={data ? `${ti("title")}: ${data.case.employeeName}` : ti("title")}
      />
      {loading && !data ? <Skeleton className="h-96" /> : null}
      {error ? (
        <p role="alert" className="text-status-bad">
          {errorText(error)}
        </p>
      ) : null}
      {data ? (
        <IntakeWizard key={data.case.id} loaded={data} {...(step ? { initialStep: step } : {})} />
      ) : null}
    </div>
  );
}
