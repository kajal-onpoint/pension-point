"use client";

import { useTranslations } from "next-intl";

/**
 * Turns an API error body ({code, message}) into text. Shared keys (errors.auth.*) live in the
 * main catalogue, platform ones under platformConsole.errors.*.
 */
export function useApiMessage(): (body: unknown) => string {
  const t = useTranslations();
  return (body) => {
    const key = (body as { message?: string } | null)?.message;
    if (key && t.has(key)) return t(key);
    if (key && t.has(`platformConsole.${key}`)) return t(`platformConsole.${key}`);
    return t("errors.generic");
  };
}
