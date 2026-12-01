"use client";

import { AUTH_COOKIES, CSRF_HEADER } from "@pp/shared";
import type { ApiResult } from "./api-client";

function readCookie(name: string): string | undefined {
  return document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

async function csrfToken(): Promise<string> {
  const existing = readCookie(AUTH_COOKIES.csrf);
  if (existing) return existing;
  const r = await fetch("/api/v1/platform/auth/csrf", { credentials: "same-origin" });
  return ((await r.json()) as { token: string }).token;
}

/**
 * Same-origin call to the platform API (onPoint staff). No tenant header: platform routes run
 * outside any tenant. The platform session cookie is httpOnly and scoped to /api/v1/platform,
 * so only these calls carry it; writes add the double-submit CSRF token.
 */
export async function platformApi<T = unknown>(
  path: string,
  init: { method?: "GET" | "POST" | "PUT"; body?: unknown } = {},
): Promise<ApiResult<T>> {
  const method = init.method ?? "GET";
  const headers: Record<string, string> = { accept: "application/json" };
  if (method !== "GET") {
    headers[CSRF_HEADER] = await csrfToken();
    headers["content-type"] = "application/json";
  }
  const res = await fetch(`/api/v1/platform${path}`, {
    method,
    credentials: "same-origin",
    headers,
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  });
  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  return { ok: res.ok, status: res.status, body: body as T };
}

/** Sends a signed-out platform user to the console sign-in, then back here. */
export function toPlatformLogin(): void {
  const next = window.location.pathname + window.location.search;
  window.location.assign(`/platform/login?next=${encodeURIComponent(next)}`);
}
