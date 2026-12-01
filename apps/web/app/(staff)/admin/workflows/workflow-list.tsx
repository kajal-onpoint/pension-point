"use client";

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DateText,
  PageHeader,
  StatusChip,
} from "@pp/ui";
import { GitBranch } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Notice, useAdmin, useErrorText, useResource } from "../admin-kit";

export interface DefinitionSummary {
  id: string;
  processType: string;
  defVersion: number;
  status: "DRAFT" | "PUBLISHED" | "RETIRED";
  stageCount: number;
  makerName: string | null;
  checkerName: string | null;
  makerId: string | null;
  updatedAt: string;
  version: number;
}

interface ProcessRow {
  processType: string;
  label: string;
  published: DefinitionSummary | null;
  draft: DefinitionSummary | null;
  history: DefinitionSummary[];
}

/** Approval workflows of this corporation: the published version of each process and any draft. */
export function WorkflowList() {
  const t = useTranslations("wfAdmin");
  const router = useRouter();
  const { can, call } = useAdmin();
  const errorText = useErrorText();
  const { data, loading } = useResource<ProcessRow[]>("/workflow-definitions");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const createDraft = async (processType: string) => {
    setBusy(processType);
    setError(null);
    const r = await call<{ id: string }>("/workflow-definitions/drafts", {
      method: "POST",
      body: { processType },
    });
    setBusy(null);
    if (r.ok) router.push(`/admin/workflows/${r.body.id}`);
    else setError(errorText(r.body));
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow={t("eyebrow")} title={t("title")} />
      <p className="max-w-3xl text-ink-muted">{t("intro")}</p>
      {error ? <Notice kind="error">{error}</Notice> : null}
      {loading && !data ? <p className="text-ink-muted">{t("loading")}</p> : null}
      <div className="grid gap-4 lg:grid-cols-2">
        {(data ?? []).map((p) => (
          <Card key={p.processType}>
            <CardHeader>
              <GitBranch aria-hidden className="size-5 text-brand" />
              <CardTitle>
                {t.has(`process.${p.processType}`) ? t(`process.${p.processType}`) : p.label}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {p.published ? (
                <p>
                  <StatusChip tone="approved">
                    {t("published", { v: p.published.defVersion })}
                  </StatusChip>{" "}
                  <span className="text-sm text-ink-muted">
                    {t("stages", { count: p.published.stageCount })} ·{" "}
                    {p.published.checkerName
                      ? `${t("approvedBy", { name: p.published.checkerName })} · `
                      : ""}
                    <DateText value={p.published.updatedAt} />
                  </span>
                </p>
              ) : (
                <p className="text-ink-muted">{t("noPublished")}</p>
              )}
              {p.draft ? (
                <p>
                  <StatusChip tone="returned">{t("draft", { v: p.draft.defVersion })}</StatusChip>{" "}
                  <span className="text-sm text-ink-muted">
                    {t("preparedBy", { name: p.draft.makerName ?? "—" })}
                  </span>
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                {p.published ? (
                  <Button asChild variant="outline">
                    <Link href={`/admin/workflows/${p.published.id}`}>{t("view")}</Link>
                  </Button>
                ) : null}
                {p.draft ? (
                  <Button asChild>
                    <Link href={`/admin/workflows/${p.draft.id}`}>
                      {can("config.workflow.publish") && !can("config.workflow.edit")
                        ? t("reviewDraft")
                        : t("openDraft")}
                    </Link>
                  </Button>
                ) : can("config.workflow.edit") ? (
                  <Button
                    loading={busy === p.processType}
                    onClick={() => createDraft(p.processType)}
                  >
                    {t("newDraft")}
                  </Button>
                ) : null}
              </div>
              {p.history.length > 1 ? (
                <details>
                  <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">
                    {t("history")}
                  </summary>
                  <ul className="flex flex-col gap-1 text-sm">
                    {p.history.map((h) => (
                      <li key={h.id}>
                        <Link className="underline" href={`/admin/workflows/${h.id}`}>
                          v{h.defVersion}
                        </Link>{" "}
                        · {t(`status.${h.status}`)} · <DateText value={h.updatedAt} />
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
