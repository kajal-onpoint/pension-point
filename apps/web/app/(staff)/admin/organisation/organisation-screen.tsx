"use client";

import {
  DESIGNATION_GROUPS,
  OFFICE_TYPES,
  type DepartmentView,
  type DesignationView,
  type OfficeView,
} from "@pp/shared";
import {
  Button,
  DataTable,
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
} from "@pp/ui";
import type { ColumnDef } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Notice, useAdmin, useErrorText, useResource, useTableLabels } from "../admin-kit";

type Kind = "departments" | "offices" | "designations";
type Row = DepartmentView | OfficeView | DesignationView;

export function OrganisationScreen({ initialTab }: { initialTab: Kind }) {
  const t = useTranslations();
  return (
    <div className="flex flex-col gap-4">
      <PageHeader eyebrow={t("admin.eyebrow")} title={t("admin.org.title")} />
      <p className="max-w-3xl text-ink-muted">{t("admin.org.intro")}</p>
      <Tabs defaultValue={initialTab}>
        <TabsList>
          <TabsTrigger value="departments">{t("admin.org.departments")}</TabsTrigger>
          <TabsTrigger value="offices">{t("admin.org.offices")}</TabsTrigger>
          <TabsTrigger value="designations">{t("admin.org.designations")}</TabsTrigger>
        </TabsList>
        {(["departments", "offices", "designations"] as const).map((k) => (
          <TabsContent key={k} value={k}>
            <MasterTable kind={k} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

function MasterTable({ kind }: { kind: Kind }) {
  const t = useTranslations();
  const { can } = useAdmin();
  const list = useResource<Row[]>(`/config/${kind}`);
  const labels = useTableLabels(t(`admin.org.${kind}`));
  const editable = can("config.org.edit");
  const [editing, setEditing] = useState<Row | "new" | null>(null);

  const columns = useMemo<ColumnDef<Row, unknown>[]>(() => {
    const cols: ColumnDef<Row, unknown>[] = [
      {
        accessorKey: "code",
        header: t("admin.org.code"),
        cell: (c) => <span className="font-mono text-sm">{c.getValue<string>()}</span>,
      },
      { accessorKey: "nameEn", header: t("admin.org.nameEn"), enableHiding: false },
      {
        accessorKey: "nameMr",
        header: t("admin.org.nameMr"),
        cell: (c) => <span lang="mr">{c.getValue<string | null>() ?? "—"}</span>,
        meta: { hideBelow: "md" },
      },
    ];
    if (kind === "offices") {
      cols.push({
        id: "type",
        header: t("admin.org.type"),
        accessorFn: (r) => (r as OfficeView).type,
        cell: (c) => t(`admin.officeType.${c.getValue<string>()}`),
      });
    }
    if (kind === "designations") {
      cols.push(
        {
          id: "group",
          header: t("admin.org.group"),
          accessorFn: (r) => (r as DesignationView).group,
        },
        {
          id: "approver",
          header: t("admin.org.approver"),
          accessorFn: (r) => (r as DesignationView).isApprover,
          cell: (c) =>
            c.getValue<boolean>() ? (
              <StatusChip tone="approved">{t("admin.yes")}</StatusChip>
            ) : (
              t("admin.no")
            ),
        },
        {
          id: "age",
          header: t("admin.org.retirementAge"),
          accessorFn: (r) => (r as DesignationView).superannuationAgeOverride,
          cell: (c) => c.getValue<number | null>() ?? t("admin.org.ruleDefault"),
          meta: { hideBelow: "lg" },
        },
      );
    }
    cols.push(
      {
        accessorKey: "active",
        header: t("admin.status"),
        cell: (c) =>
          c.getValue<boolean>() ? (
            <StatusChip tone="approved">{t("admin.active")}</StatusChip>
          ) : (
            <StatusChip tone="held">{t("admin.inactive")}</StatusChip>
          ),
      },
      {
        id: "actions",
        header: t("admin.actions"),
        enableSorting: false,
        cell: (c) =>
          editable ? (
            <Button size="sm" variant="outline" onClick={() => setEditing(c.row.original)}>
              {t("admin.edit")}
            </Button>
          ) : null,
      },
    );
    return cols;
  }, [t, kind, editable]);

  return (
    <>
      <DataTable
        columns={columns}
        data={list.data ?? []}
        getRowId={(r) => r.id}
        labels={labels}
        toolbar={
          editable ? (
            <Button onClick={() => setEditing("new")}>{t(`admin.org.add.${kind}`)}</Button>
          ) : undefined
        }
      />
      <MasterDialog
        kind={kind}
        row={editing}
        onClose={() => setEditing(null)}
        onSaved={list.reload}
      />
    </>
  );
}

function MasterDialog({
  kind,
  row,
  onClose,
  onSaved,
}: {
  kind: Kind;
  row: Row | "new" | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations();
  const { call } = useAdmin();
  const errorText = useErrorText();
  const [f, setF] = useState<Record<string, string | boolean>>({});
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isNew = row === "new";

  useEffect(() => {
    if (row === null) return;
    setErr(null);
    if (row === "new") {
      setF({
        code: "",
        nameEn: "",
        nameMr: "",
        type: "PRABHAG_SAMITI",
        group: "C",
        isApprover: false,
        age: "",
        active: true,
      });
    } else {
      setF({
        code: row.code,
        nameEn: row.nameEn,
        nameMr: row.nameMr ?? "",
        type: (row as OfficeView).type ?? "OTHER",
        group: (row as DesignationView).group ?? "C",
        isApprover: (row as DesignationView).isApprover ?? false,
        age: String((row as DesignationView).superannuationAgeOverride ?? ""),
        active: row.active,
      });
    }
  }, [row]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const body: Record<string, unknown> = {
      code: String(f.code).trim().toUpperCase(),
      nameEn: f.nameEn,
      nameMr: f.nameMr || null,
      active: f.active,
    };
    if (kind === "offices") body.type = f.type;
    if (kind === "designations") {
      body.group = f.group;
      body.isApprover = f.isApprover;
      body.superannuationAgeOverride = f.age ? Number(f.age) : null;
    }
    if (!isNew && row) body.version = row.version;
    setBusy(true);
    const r = await call(isNew ? `/config/${kind}` : `/config/${kind}/${(row as Row).id}`, {
      method: isNew ? "POST" : "PUT",
      body,
    });
    setBusy(false);
    if (r.ok) {
      onClose();
      onSaved();
    } else setErr(errorText(r.body));
  }

  return (
    <Dialog open={row !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title={
          isNew
            ? t(`admin.org.add.${kind}`)
            : t("admin.org.editTitle", { code: String(f.code ?? "") })
        }
        closeLabel={t("common.close")}
      >
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Field label={t("admin.org.code")} hint={t("admin.org.codeHint")} required>
            <Input
              className="font-mono"
              value={String(f.code ?? "")}
              onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })}
            />
          </Field>
          <Field label={t("admin.org.nameEn")} required>
            <Input
              value={String(f.nameEn ?? "")}
              onChange={(e) => setF({ ...f, nameEn: e.target.value })}
            />
          </Field>
          <Field label={t("admin.org.nameMr")}>
            <Input
              lang="mr"
              value={String(f.nameMr ?? "")}
              onChange={(e) => setF({ ...f, nameMr: e.target.value })}
            />
          </Field>
          {kind === "offices" ? (
            <Field label={t("admin.org.type")} required>
              <Select value={String(f.type)} onChange={(e) => setF({ ...f, type: e.target.value })}>
                {OFFICE_TYPES.map((o) => (
                  <option key={o} value={o}>
                    {t(`admin.officeType.${o}`)}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
          {kind === "designations" ? (
            <>
              <Field label={t("admin.org.group")} required>
                <Select
                  value={String(f.group)}
                  onChange={(e) => setF({ ...f, group: e.target.value })}
                >
                  {DESIGNATION_GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {t("admin.org.groupLabel", { group: g })}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t("admin.org.retirementAge")} hint={t("admin.org.retirementAgeHint")}>
                <Input
                  type="number"
                  min={50}
                  max={70}
                  value={String(f.age ?? "")}
                  onChange={(e) => setF({ ...f, age: e.target.value })}
                />
              </Field>
              <label className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  className="size-5"
                  checked={Boolean(f.isApprover)}
                  onChange={(e) => setF({ ...f, isApprover: e.target.checked })}
                />
                {t("admin.org.approverLabel")}
              </label>
            </>
          ) : null}
          <label className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              className="size-5"
              checked={Boolean(f.active)}
              onChange={(e) => setF({ ...f, active: e.target.checked })}
            />
            {t("admin.org.activeLabel")}
          </label>
          {err ? <Notice kind="error">{err}</Notice> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              {t("admin.cancel")}
            </Button>
            <Button type="submit" loading={busy}>
              {t("admin.save")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
