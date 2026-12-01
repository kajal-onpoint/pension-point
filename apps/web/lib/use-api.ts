"use client";

import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { api, type ApiResult } from "./api-client";

/** The tenant code the root layout puts on <html data-tenant>, resolved from the host (never user input). */
export function tenantCode(): string {
  return typeof document === "undefined" ? "" : (document.documentElement.dataset.tenant ?? "");
}

export interface ApiErrorBody {
  code?: string;
  message?: string;
  details?: {
    missing?: string[];
    issues?: { stage: string; message: string }[];
    fields?: { path: string; message: string }[];
  };
}

/** Calls the API for the current tenant. */
export function call<T>(
  path: string,
  init: { method?: "GET" | "POST" | "PUT"; body?: unknown } = {},
): Promise<ApiResult<T>> {
  return api<T>(tenantCode(), path, init);
}

/** Loads a resource on mount; `reload` refetches, `set` replaces it after a write that returns it. */
export function useResource<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiErrorBody | null>(null);
  const [status, setStatus] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    try {
      const r = await call<T>(path);
      setStatus(r.status);
      if (r.ok) {
        setData(r.body);
        setError(null);
      } else setError((r.body as ApiErrorBody) ?? { code: "unknown" });
    } catch {
      setError({ code: "network" });
    } finally {
      setLoading(false);
    }
  }, [path]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { data, error, status, loading, reload, set: setData };
}

/** Translated text for an API error body: its `errors.*` message key, else a generic line. */
export function useApiErrorText() {
  const t = useTranslations();
  return (body: unknown, values?: Record<string, string | number>): string => {
    const b = (body ?? {}) as ApiErrorBody;
    const key = b.message?.startsWith("errors.")
      ? b.message
      : b.code
        ? `errors.${b.code}`
        : "errors.generic";
    if (t.has(key)) return t(key, { count: b.details?.missing?.length ?? 0, ...values });
    return `${t("errors.generic")} (${b.code ?? "?"})`;
  };
}
