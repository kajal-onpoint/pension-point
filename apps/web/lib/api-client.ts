"use client";

import { AUTH_COOKIES, CSRF_HEADER } from "@pp/shared";

/** Result of a browser call to the API: body plus status, never throws on 4xx. */
export interface ApiResult<T> {
  ok: boolean;
  status: number;
  body: T;
}

function readCookie(name: string): string | undefined {
  return document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

async function csrfToken(tenantCode: string, fresh = false): Promise<string> {
  if (!fresh) {
    const existing = readCookie(AUTH_COOKIES.csrf);
    if (existing) return existing;
  }
  const r = await fetch("/api/v1/auth/csrf", {
    credentials: "same-origin",
    headers: { "x-tenant-code": tenantCode },
  });
  return ((await r.json()) as { token: string }).token;
}

/**
 * Same-origin call through the Next.js rewrite, so the httpOnly session cookies travel with it.
 * Writes carry the double-submit CSRF token.
 */
export async function api<T = unknown>(
  tenantCode: string,
  path: string,
  init: { method?: "GET" | "POST" | "PUT" | "DELETE"; body?: unknown; retryCsrf?: boolean } = {},
): Promise<ApiResult<T>> {
  const method = init.method ?? "GET";
  const headers: Record<string, string> = {
    "x-tenant-code": tenantCode,
    accept: "application/json",
  };
  const send = async (freshCsrf: boolean) => {
    if (method !== "GET") {
      headers[CSRF_HEADER] = await csrfToken(tenantCode, freshCsrf);
      headers["content-type"] = "application/json";
    }
    return fetch(`/api/v1${path}`, {
      method,
      credentials: "same-origin",
      headers,
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
    });
  };
  let res = await send(false);
  if (
    init.retryCsrf !== false &&
    method !== "GET" &&
    res.status === 403
  ) {
    const text = await res.clone().text();
    const body = text ? (JSON.parse(text) as { code?: string }) : null;
    if (body?.code === "auth.csrf") res = await send(true);
  }
  const text = await res.text();
  return { ok: res.ok, status: res.status, body: (text ? JSON.parse(text) : null) as T };
}
