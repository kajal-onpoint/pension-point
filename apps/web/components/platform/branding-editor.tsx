"use client";

import { Button, cn, readableTextOn, validateBranding, type TenantBranding } from "@pp/ui";
import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";

export const BRANDING_FIELDS: (keyof TenantBranding)[] = [
  "primary",
  "secondary",
  "accent",
  "accent2",
  "background",
];

/** Contrast problems per field, as text (empty object when the palette passes WCAG AA). */
export function useBrandingIssues(
  b: TenantBranding,
): Partial<Record<keyof TenantBranding, string>> {
  const t = useTranslations("platformConsole.contrast");
  const out: Partial<Record<keyof TenantBranding, string>> = {};
  for (const i of validateBranding(b)) {
    out[i.field] ??= t(i.code, {
      ratio: i.ratio?.toFixed(2) ?? "",
      required: i.required ?? "",
    });
  }
  return out;
}

const HEX = /^#[0-9A-Fa-f]{6}$/;

/**
 * Five brand colours with a live preview. Colour pickers are paired with a hex text box so the
 * value can be typed or pasted, and each field shows its contrast problem in words.
 */
export function BrandingEditor({
  value,
  onChange,
  idPrefix,
}: {
  value: TenantBranding;
  onChange: (b: TenantBranding) => void;
  idPrefix: string;
}) {
  const t = useTranslations("platformConsole");
  const issues = useBrandingIssues(value);
  const safe = (k: keyof TenantBranding, fallback: string) =>
    HEX.test(value[k]) ? value[k] : fallback;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <div className="flex flex-col gap-4">
        {BRANDING_FIELDS.map((k) => {
          const id = `${idPrefix}-${k}`;
          const err = issues[k];
          return (
            <div key={k} className="flex flex-col gap-1.5">
              <label htmlFor={id} className="font-semibold">
                {t(`colour.${k}`)}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label={t(`colour.${k}`)}
                  value={safe(k, "#000000")}
                  onChange={(e) => onChange({ ...value, [k]: e.target.value.toUpperCase() })}
                  className="h-11 w-14 shrink-0 cursor-pointer rounded-md border border-line-strong bg-surface p-1"
                />
                <input
                  id={id}
                  value={value[k]}
                  maxLength={7}
                  spellCheck={false}
                  aria-invalid={err ? true : undefined}
                  aria-describedby={err ? `${id}-err` : undefined}
                  onChange={(e) => onChange({ ...value, [k]: e.target.value.trim() })}
                  className={cn(
                    "h-11 w-32 rounded-md border bg-surface px-3 font-mono text-base uppercase",
                    err ? "border-status-bad" : "border-line-strong",
                  )}
                />
              </div>
              {err ? (
                <p id={`${id}-err`} className="text-sm text-status-bad">
                  {err}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
      <BrandingPreview branding={value} />
    </div>
  );
}

function BrandingPreview({ branding }: { branding: TenantBranding }) {
  const t = useTranslations("platformConsole.detail");
  const ok = (c: string, f: string) => (HEX.test(c) ? c : f);
  const primary = ok(branding.primary, "#1F3A4D");
  const accent = ok(branding.accent, "#E2B53B");
  const style: CSSProperties = { backgroundColor: ok(branding.background, "#F5F5F2") };
  return (
    <figure aria-label={t("preview")} className="overflow-hidden rounded-lg border border-line">
      <div
        className="flex items-center gap-2 px-4 py-3 font-semibold"
        style={{ backgroundColor: primary, color: readableTextOn(primary) }}
      >
        <span className="flex-1">Pension Point</span>
        <span
          className="rounded-full px-2 py-0.5 text-sm"
          style={{ backgroundColor: accent, color: readableTextOn(accent) }}
        >
          {t("previewBadge")}
        </span>
      </div>
      <div className="flex flex-col gap-3 p-4" style={style}>
        <div className="flex flex-col gap-3 rounded-md bg-white p-4 text-[#16191D] shadow-sm">
          <p>{t("previewCard")}</p>
          <span
            className="underline underline-offset-4"
            style={{ color: ok(branding.secondary, "#235E86") }}
          >
            {t("previewLink")}
          </span>
          <Button
            type="button"
            tabIndex={-1}
            aria-hidden
            className="self-start"
            style={{ backgroundColor: primary, color: readableTextOn(primary) }}
          >
            {t("previewButton")}
          </Button>
          <span
            className="self-start rounded-full px-2.5 py-0.5 text-sm font-semibold"
            style={{
              backgroundColor: ok(branding.accent2, "#B65F1F"),
              color: readableTextOn(ok(branding.accent2, "#B65F1F")),
            }}
          >
            12
          </span>
        </div>
      </div>
      <figcaption className="sr-only">{t("preview")}</figcaption>
    </figure>
  );
}
