"use client";

import type { PayCommissionCode, PayConcordanceRowView, PayLevelsView } from "@pp/shared";
import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { useResource } from "../../../../lib/use-api";
import { F } from "./kit";
import {
  concordanceRowLabel,
  gradePayChoicesForLevel,
  matchConcordanceRowSn,
  payMasterLevelLabel,
} from "./pay-level-options";

export function PayLevelFields({
  pc,
  levelCode,
  gradePay,
  onLevelCode,
  onGradePay,
}: {
  pc: PayCommissionCode | null;
  levelCode: string | null | undefined;
  gradePay: number | null | undefined;
  onLevelCode: (v: string | null) => void;
  onGradePay: (v: number | null) => void;
}) {
  const t = useTranslations("intake");
  const concordance = useResource<PayConcordanceRowView[]>(
    pc ? "/pay-commissions/concordance-matrix" : null,
  );
  const levels = useResource<PayLevelsView>(
    pc && !concordance.data?.length && !concordance.loading
      ? `/pay-commissions/${encodeURIComponent(pc)}/levels`
      : null,
  );

  const useConcordance = Boolean(concordance.data?.length);
  const loading = Boolean(pc && concordance.loading);

  const { options, optionText, selectValue, onPick } = useMemo(() => {
    if (!pc) {
      return {
        options: [] as string[],
        optionText: {} as Record<string, string>,
        selectValue: "",
        onPick: (_v: string) => {},
      };
    }
    if (useConcordance && concordance.data) {
      const rows = concordance.data;
      const opts = rows.map((r) => String(r.sn));
      const text: Record<string, string> = {};
      for (const r of rows) text[String(r.sn)] = concordanceRowLabel(pc, r);
      const sn = matchConcordanceRowSn(rows, pc, levelCode, gradePay);
      return {
        options: opts,
        optionText: text,
        selectValue: sn != null ? String(sn) : "",
        onPick: (v: string) => {
          const row = rows.find((r) => r.sn === Number(v));
          if (!row) return;
          const code = row.levelByCommission[pc];
          if (code) onLevelCode(code);
          if (pc === "6PC" && row.pc6GradePay != null) onGradePay(row.pc6GradePay);
        },
      };
    }
    const lv = levels.data?.levels ?? [];
    const opts = lv.map((l) => l.code);
    const text: Record<string, string> = {};
    for (const l of lv) text[l.code] = payMasterLevelLabel(pc, l);
    return {
      options: opts,
      optionText: text,
      selectValue: levelCode ?? "",
      onPick: (v: string) => {
        onLevelCode(v || null);
        if (pc === "6PC") {
          const level = lv.find((x) => x.code === v);
          if (level?.grade_pay != null) onGradePay(level.grade_pay);
        }
      },
    };
  }, [
    pc,
    useConcordance,
    concordance.data,
    levels.data,
    levelCode,
    gradePay,
    onLevelCode,
    onGradePay,
  ]);

  const gradePayOptions = useMemo(() => {
    if (pc !== "6PC" || !useConcordance || !concordance.data) return [] as string[];
    return gradePayChoicesForLevel(concordance.data, levelCode).map(String);
  }, [pc, useConcordance, concordance.data, levelCode]);

  const showLevelSelect = Boolean(pc && options.length > 0);
  const levelHint = loading
    ? t("payConcordance.loadingLevels")
    : showLevelSelect
      ? t("payConcordance.levelPickHint")
      : pc && t.has(`levelHint.${pc}`)
        ? t(`levelHint.${pc}` as "title")
        : undefined;

  return (
    <>
      <F
        k="pay.levelCode"
        kind={showLevelSelect ? "select" : "text"}
        value={showLevelSelect ? selectValue : levelCode}
        onChange={(v) => {
          if (showLevelSelect) onPick(String(v ?? ""));
          else onLevelCode(v == null || v === "" ? null : String(v));
        }}
        options={showLevelSelect ? options : undefined}
        optionText={showLevelSelect ? optionText : undefined}
        hint={levelHint}
        required
      />
      {pc === "6PC" ? (
        gradePayOptions.length > 1 ? (
          <F
            k="pay.gradePay"
            showKey="pay.basicPay"
            kind="select"
            value={gradePay != null ? String(gradePay) : ""}
            onChange={(v) => onGradePay(v == null || v === "" ? null : Number(v))}
            options={gradePayOptions}
            required
            hint={t("payConcordance.gradePayPickHint")}
          />
        ) : (
          <F
            k="pay.gradePay"
            showKey="pay.basicPay"
            kind="number"
            value={gradePay}
            onChange={(v) => onGradePay(v == null ? null : Number(v))}
            required
            hint={t("f.pay.gradePayNote")}
          />
        )
      ) : null}
    </>
  );
}