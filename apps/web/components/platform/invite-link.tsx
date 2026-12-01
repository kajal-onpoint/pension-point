"use client";

import type { PlatformTenantInvite } from "@pp/shared";
import { Button, formatDate } from "@pp/ui";
import { Check, Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { inviteUrl } from "../../lib/tenant-host";

/** DD/MM/YYYY in India time for an ISO timestamp. */
function istDate(iso: string): string {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(iso));
  return formatDate(ymd);
}

/**
 * Shows a Tenant Admin invite link once (the API stores only its hash). The link opens on the
 * tenant's own site; on a host without tenant subdomains only the path can be shown.
 */
export function InviteLink({ code, invite }: { code: string; invite: PlatformTenantInvite }) {
  const t = useTranslations("platformConsole.invite");
  const [url, setUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setUrl(inviteUrl(code, invite.link, window.location));
  }, [code, invite.link]);

  const text = url ?? invite.link;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      aria-labelledby="invite-title"
      className="flex flex-col gap-3 rounded-lg border border-accent bg-accent/10 p-4"
    >
      <h2 id="invite-title" className="text-lg font-semibold">
        {t("title")}
      </h2>
      <p>{t("once", { date: istDate(invite.expiresAt) })}</p>
      {url ? null : (
        <p className="text-ink-muted">
          {t("noAddress", { example: "pensionpoint.in", code: code.toLowerCase() })}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <code className="min-w-0 flex-1 rounded-md border border-line bg-surface px-3 py-2 text-sm break-all">
          {text}
        </code>
        <Button type="button" variant="outline" onClick={() => void copy()} aria-live="polite">
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
          {copied ? t("copied") : t("copy")}
        </Button>
      </div>
    </section>
  );
}
