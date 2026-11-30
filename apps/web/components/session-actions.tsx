"use client";

import { LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { api } from "../lib/api-client";

/** Refresh a little before the 5-minute access token expires, while the page is open. */
const REFRESH_EVERY_MS = 4 * 60_000;

/**
 * Sign-out button, plus a quiet keep-alive: the session is refreshed before the access token
 * expires, but only if the user typed, clicked or scrolled since the last refresh. An untouched
 * tab stops refreshing, so the 15-minute idle timeout (docs/08 §2) still applies; when the
 * session has ended the user is sent to sign in again.
 */
export function SessionActions({ tenantCode }: { tenantCode: string }) {
  const t = useTranslations("user");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const toLogin = () => {
      const next = window.location.pathname + window.location.search;
      window.location.assign(`/login?reason=expired&next=${encodeURIComponent(next)}`);
    };
    let active = false;
    const mark = () => {
      active = true;
    };
    const events = ["pointerdown", "keydown", "scroll"] as const;
    events.forEach((e) => window.addEventListener(e, mark, { passive: true }));
    const tick = async () => {
      if (!active) return;
      active = false;
      try {
        const r = await api(tenantCode, "/auth/refresh", { method: "POST" });
        if (r.status === 401 && (r.body as { code?: string } | null)?.code !== "auth.refreshRace") {
          toLogin();
        }
      } catch {
        /* offline: try again next tick */
      }
    };
    const id = window.setInterval(tick, REFRESH_EVERY_MS);
    return () => {
      window.clearInterval(id);
      events.forEach((e) => window.removeEventListener(e, mark));
    };
  }, [tenantCode]);

  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await api(tenantCode, "/auth/logout", { method: "POST" });
        } finally {
          window.location.assign("/login");
        }
      }}
      className="flex min-h-11 items-center gap-2 rounded-md border border-current/30 px-3 text-sm font-semibold hover:bg-white/10"
    >
      <LogOut className="size-4" aria-hidden />
      <span className="max-sm:sr-only">{t("signOut")}</span>
    </button>
  );
}
