/**
 * Tenant branding → design tokens. A tenant supplies a handful of colours; everything else
 * (text-on-brand colours, tints, focus ring) is derived here so that any palette stays
 * readable. `validateBranding` is what the admin portal runs before saving (docs/11 §4).
 */

export interface TenantBranding {
  /** Header, primary buttons, active nav. Must carry text. */
  primary: string;
  /** Links, in-progress status, secondary emphasis. Used as text on white. */
  secondary: string;
  /** Highlights such as the environment badge. Fill only. */
  accent: string;
  /** Second highlight (counts, returned-state accents). Fill only. */
  accent2: string;
  /** Page background behind cards. */
  background: string;
}

/** Surface colour of cards and inputs; fixed across tenants. */
export const SURFACE = "#FFFFFF";
const LIGHT_TEXT = "#FFFFFF";
const DARK_TEXT = "#16191D";

const HEX = /^#([0-9a-f]{6})$/i;

function channels(hex: string): [number, number, number] {
  const m = HEX.exec(hex);
  if (!m?.[1]) throw new Error(`Expected a #RRGGBB colour, got "${hex}"`);
  const n = Number.parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** WCAG 2.1 relative luminance. */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = channels(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two colours, 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** White or near-black, whichever reads better on `fill`. */
export function readableTextOn(fill: string): string {
  return contrastRatio(fill, LIGHT_TEXT) >= contrastRatio(fill, DARK_TEXT) ? LIGHT_TEXT : DARK_TEXT;
}

export type BrandingIssueCode =
  | "INVALID_COLOUR"
  | "PRIMARY_TEXT_CONTRAST"
  | "PRIMARY_UI_CONTRAST"
  | "SECONDARY_TEXT_CONTRAST"
  | "ACCENT_TEXT_CONTRAST"
  | "BACKGROUND_TEXT_CONTRAST";

export interface BrandingIssue {
  code: BrandingIssueCode;
  field: keyof TenantBranding;
  /** Measured ratio, rounded to 2 places. */
  ratio?: number;
  required?: number;
}

/** AA thresholds: 4.5 for body text, 3 for UI components and large text. */
const AA_TEXT = 4.5;
const AA_UI = 3;

/** Check a palette against WCAG AA in the roles the shell uses it for. Empty means valid. */
export function validateBranding(b: TenantBranding): BrandingIssue[] {
  const fields: (keyof TenantBranding)[] = [
    "primary",
    "secondary",
    "accent",
    "accent2",
    "background",
  ];
  const bad = fields.filter((f) => !HEX.test(b[f]));
  if (bad.length) return bad.map((field) => ({ code: "INVALID_COLOUR", field }));

  const issues: BrandingIssue[] = [];
  const check = (
    code: BrandingIssueCode,
    field: keyof TenantBranding,
    a: string,
    c: string,
    required: number,
  ) => {
    const ratio = contrastRatio(a, c);
    if (ratio < required)
      issues.push({ code, field, ratio: Math.round(ratio * 100) / 100, required });
  };
  check("PRIMARY_TEXT_CONTRAST", "primary", b.primary, readableTextOn(b.primary), AA_TEXT);
  check("PRIMARY_UI_CONTRAST", "primary", b.primary, b.background, AA_UI);
  check("SECONDARY_TEXT_CONTRAST", "secondary", b.secondary, SURFACE, AA_TEXT);
  check("ACCENT_TEXT_CONTRAST", "accent", b.accent, readableTextOn(b.accent), AA_TEXT);
  check("ACCENT_TEXT_CONTRAST", "accent2", b.accent2, readableTextOn(b.accent2), AA_TEXT);
  check("BACKGROUND_TEXT_CONTRAST", "background", b.background, DARK_TEXT, AA_TEXT);
  return issues;
}

/**
 * CSS custom properties for a tenant, set on <html>. `styles.css` maps these onto Tailwind
 * colours (bg-brand, text-on-brand, …), so components never hard-code a tenant colour.
 */
export function brandingToCssVars(b: TenantBranding): Record<string, string> {
  return {
    "--brand-primary": b.primary,
    "--brand-on-primary": readableTextOn(b.primary),
    "--brand-secondary": b.secondary,
    "--brand-on-secondary": readableTextOn(b.secondary),
    "--brand-accent": b.accent,
    "--brand-on-accent": readableTextOn(b.accent),
    "--brand-accent2": b.accent2,
    "--brand-on-accent2": readableTextOn(b.accent2),
    "--brand-bg": b.background,
  };
}

/** Neutral palette used before a tenant is resolved (platform admin, error pages). */
export const DEFAULT_BRANDING: TenantBranding = {
  primary: "#1F3A4D",
  secondary: "#235E86",
  accent: "#E2B53B",
  accent2: "#B65F1F",
  background: "#F5F5F2",
};
