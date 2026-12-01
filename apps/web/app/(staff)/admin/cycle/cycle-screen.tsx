"use client";

import {
  BANK_FILE_FORMATS,
  LUMP_SUM_ROUTINGS,
  TREASURY_MODES,
  type CycleSettingsView,
} from "@pp/shared";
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
  Skeleton,
} from "@pp/ui";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Notice, ReasonDialog, useAdmin, useResource } from "../admin-kit";

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

/** PP-2-12: monthly cycle settings. Changes need a written reason (audited). */
export function CycleScreen() {
  const t = useTranslations();
  const { can, call } = useAdmin();
  const cur = useResource<CycleSettingsView>("/config/cycle-settings");
  const [f, setF] = useState<CycleSettingsView | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const editable = can("config.cycle.edit");
  useEffect(() => {
    if (cur.data) setF(cur.data);
  }, [cur.data]);

  if (!f) return <Skeleton className="h-96" />;
  const num = (v: string) => (v === "" ? null : Number(v));
  const bad = f.cutoffDay < f.openDay;

  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <PageHeader eyebrow={t("admin.eyebrow")} title={t("admin.cycle.title")} />
      <p className="text-ink-muted">{t("admin.cycle.intro")}</p>
      <Card>
        <CardHeader>
          <CardTitle>{t("admin.cycle.calendar")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label={t("admin.cycle.openDay")} hint={t("admin.cycle.dayHint")}>
            <Input
              type="number"
              min={1}
              max={28}
              disabled={!editable}
              value={f.openDay}
              onChange={(e) => setF({ ...f, openDay: Number(e.target.value) })}
            />
          </Field>
          <Field
            label={t("admin.cycle.cutoffDay")}
            hint={t("admin.cycle.cutoffHint")}
            error={bad ? t("errors.config.cycle.cutoffBeforeOpen") : undefined}
          >
            <Input
              type="number"
              min={1}
              max={28}
              disabled={!editable}
              value={f.cutoffDay}
              onChange={(e) => setF({ ...f, cutoffDay: Number(e.target.value) })}
            />
          </Field>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("admin.cycle.payment")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label={t("admin.cycle.lumpSum")} hint={t("admin.cycle.lumpSumHint")}>
            <Select
              disabled={!editable}
              value={f.lumpSumRouting}
              onChange={(e) =>
                setF({
                  ...f,
                  lumpSumRouting: e.target.value as CycleSettingsView["lumpSumRouting"],
                })
              }
            >
              {LUMP_SUM_ROUTINGS.map((v) => (
                <option key={v} value={v}>
                  {t(`admin.cycle.lumpSumOpt.${v}`)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("admin.cycle.treasuryMode")}>
            <Select
              disabled={!editable}
              value={f.treasuryMode}
              onChange={(e) =>
                setF({ ...f, treasuryMode: e.target.value as CycleSettingsView["treasuryMode"] })
              }
            >
              {TREASURY_MODES.map((v) => (
                <option key={v} value={v}>
                  {t(`admin.cycle.treasuryOpt.${v}`)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("admin.cycle.bankFile")}>
            <Select
              disabled={!editable}
              value={f.bankFileFormat}
              onChange={(e) =>
                setF({
                  ...f,
                  bankFileFormat: e.target.value as CycleSettingsView["bankFileFormat"],
                })
              }
            >
              {BANK_FILE_FORMATS.map((v) => (
                <option key={v} value={v}>
                  {t(`admin.cycle.bankOpt.${v}`)}
                </option>
              ))}
            </Select>
          </Field>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("admin.cycle.lc")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label={t("admin.cycle.lcDueMonth")}>
            <Select
              disabled={!editable}
              value={f.lcDueMonth}
              onChange={(e) => setF({ ...f, lcDueMonth: Number(e.target.value) })}
            >
              {MONTHS.map((m) => (
                <option key={m} value={m}>
                  {t(`admin.months.${m}`)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("admin.cycle.lcGrace")} hint={t("admin.cycle.lcGraceHint")}>
            <Input
              type="number"
              min={0}
              max={24}
              disabled={!editable}
              value={f.lcGraceMonths ?? ""}
              onChange={(e) => setF({ ...f, lcGraceMonths: num(e.target.value) })}
            />
          </Field>
          <Field label={t("admin.cycle.lcExempt")} hint={t("admin.cycle.lcExemptHint")}>
            <Input
              type="number"
              min={0}
              max={24}
              disabled={!editable}
              value={f.lcExemptFirstMonths ?? ""}
              onChange={(e) => setF({ ...f, lcExemptFirstMonths: num(e.target.value) })}
            />
          </Field>
          <label className="flex min-h-11 items-center gap-3 sm:col-span-2">
            <input
              type="checkbox"
              className="size-5"
              disabled={!editable}
              checked={f.autoDetach}
              onChange={(e) => setF({ ...f, autoDetach: e.target.checked })}
            />
            {t("admin.cycle.autoDetach")}
          </label>
        </CardContent>
      </Card>
      {msg ? <Notice kind="ok">{msg}</Notice> : null}
      {editable ? (
        <div>
          <Button disabled={bad} onClick={() => setConfirm(true)}>
            {t("admin.save")}
          </Button>
        </div>
      ) : null}
      <ReasonDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={t("admin.cycle.confirmTitle")}
        confirmLabel={t("admin.save")}
        onConfirm={async (reason) => {
          const r = await call("/config/cycle-settings", { method: "PUT", body: { ...f, reason } });
          if (r.ok) {
            setMsg(t("admin.saved"));
            void cur.reload();
          }
          return r;
        }}
      />
    </div>
  );
}
