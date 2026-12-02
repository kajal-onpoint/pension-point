"use client";

import type { PayConcordanceRowView, PayCommissionCode } from "@pp/shared";
import { cn } from "@pp/ui";
import { useTranslations } from "next-intl";

export function PayConcordancePanel({
  rows,
  payCommission,
  levelCode,
  onPickLevel,
}: {
  rows: PayConcordanceRowView[];
  payCommission: PayCommissionCode | null;
  levelCode?: string | null;
  onPickLevel?: (code: string) => void;
}) {
  const t = useTranslations("intake.payConcordance");
  if (!rows.length) return null;

  const selectedKey = levelCode ?? null;
  const cellFor = (row: PayConcordanceRowView) =>
    payCommission ? (row.levelByCommission[payCommission] ?? null) : null;

  return (
    <div className="col-span-full flex flex-col gap-2">
      <p className="text-sm text-ink-muted">{t("intro")}</p>
      <div className="max-h-[min(24rem,50vh)] overflow-auto rounded-md border border-line">
        <table className="w-full min-w-[56rem] border-collapse text-xs">
          <thead className="sticky top-0 z-[1] bg-sunken">
            <tr className="border-b border-line">
              <th colSpan={2} className="border-r border-line px-2 py-1.5 text-left font-semibold">
                {t("pc4")}
              </th>
              <th colSpan={2} className="border-r border-line px-2 py-1.5 text-left font-semibold">
                {t("pc5")}
              </th>
              <th colSpan={3} className="border-r border-line px-2 py-1.5 text-left font-semibold">
                {t("pc6")}
              </th>
              <th colSpan={2} className="px-2 py-1.5 text-left font-semibold">
                {t("pc7")}
              </th>
            </tr>
            <tr className="border-b border-line text-ink-muted">
              <th className="w-10 border-r border-line px-1 py-1 font-medium">{t("sn")}</th>
              <th className="border-r border-line px-2 py-1 font-medium">{t("pc4Scale")}</th>
              <th className="border-r border-line px-2 py-1 font-medium">{t("pc5Grade")}</th>
              <th className="border-r border-line px-2 py-1 font-medium">{t("pc5Scale")}</th>
              <th className="border-r border-line px-2 py-1 font-medium">{t("pc6Band")}</th>
              <th className="border-r border-line px-2 py-1 font-medium">{t("pc6BandRange")}</th>
              <th className="border-r border-line px-2 py-1 font-medium">{t("pc6Gp")}</th>
              <th className="border-r border-line px-2 py-1 font-medium">{t("pc7Level")}</th>
              <th className="px-2 py-1 font-medium">{t("pc7Range")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const cell = cellFor(row);
              const active = selectedKey != null && cell != null && cell === selectedKey;
              const pickable = Boolean(onPickLevel && cell);
              return (
                <tr
                  key={row.sn}
                  className={cn(
                    "border-b border-line/70",
                    active && "bg-brand/10",
                    pickable && "cursor-pointer hover:bg-brand/5",
                  )}
                  onClick={pickable ? () => onPickLevel!(cell!) : undefined}
                >
                  <td className="border-r border-line px-1 py-1 text-center tabular-nums">{row.sn}</td>
                  <td className="border-r border-line px-2 py-1 font-mono">{row.pc4Scale ?? "—"}</td>
                  <td className="border-r border-line px-2 py-1">{row.pc5Grade ?? "—"}</td>
                  <td className="border-r border-line px-2 py-1 font-mono">{row.pc5Scale ?? "—"}</td>
                  <td className="border-r border-line px-2 py-1">{row.pc6PayBand ?? "—"}</td>
                  <td className="border-r border-line px-2 py-1 tabular-nums">{row.pc6BandRange ?? "—"}</td>
                  <td className="border-r border-line px-2 py-1 tabular-nums">{row.pc6GradePay ?? "—"}</td>
                  <td className="border-r border-line px-2 py-1 font-mono">{row.pc7Level ?? "—"}</td>
                  <td className="px-2 py-1 tabular-nums">{row.pc7PayRange ?? "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-ink-muted">{t("adminNote")}</p>
    </div>
  );
}