"use client";

import type { LoginResponse, LoginStatus, MfaEnrolmentStart } from "@pp/shared";
import { Button, Field, Input } from "@pp/ui";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { PasswordInput } from "../../../../components/password-input";
import { platformApi } from "../../../../lib/platform-api";
import { useApiMessage } from "../../../../lib/platform-messages";

type Step =
  { kind: "credentials" } | { kind: "mfa" } | { kind: "enrol"; setup: MfaEnrolmentStart | null };

/**
 * onPoint staff sign-in for the platform console. Password first; if the API still asks for a
 * TOTP step (MFA policy is the auth module's call), the code or enrolment step follows.
 */
export function PlatformLogin({ next }: { next: string }) {
  const t = useTranslations("platformConsole.login");
  const tRoot = useTranslations();
  const messageOf = useApiMessage();
  const [step, setStep] = useState<Step>({ kind: "credentials" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => heading.current?.focus(), [step.kind]);

  async function run<T>(fn: () => Promise<{ ok: boolean; body: T }>) {
    setBusy(true);
    setError(null);
    try {
      const r = await fn();
      if (!r.ok) setError(messageOf(r.body));
      return r;
    } catch {
      setError(tRoot("login.unavailable"));
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function follow(status: LoginStatus) {
    if (status === "OK") {
      window.location.assign(next);
      return;
    }
    if (status === "MFA_REQUIRED") return setStep({ kind: "mfa" });
    setStep({ kind: "enrol", setup: null });
    const r = await run(() =>
      platformApi<MfaEnrolmentStart>("/auth/mfa/enrol/start", { method: "POST" }),
    );
    if (r?.ok) setStep({ kind: "enrol", setup: r.body });
  }

  async function onCredentials(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const username = String(f.get("username") ?? "").trim();
    const password = String(f.get("password") ?? "");
    if (!username || !password) {
      setError(t("fillIn"));
      return;
    }
    const r = await run(() =>
      platformApi<LoginResponse>("/auth/login", { method: "POST", body: { username, password } }),
    );
    if (r?.ok) await follow(r.body.status);
  }

  async function onCode(e: FormEvent<HTMLFormElement>, path: string) {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get("code") ?? "").trim();
    const r = await run(() => platformApi<LoginResponse>(path, { method: "POST", body: { code } }));
    if (r?.ok) await follow(r.body.status);
  }

  const errorBox = error ? (
    <div
      role="alert"
      className="rounded-md border border-status-bad bg-status-bad/5 p-3 text-status-bad"
    >
      {error}
    </div>
  ) : null;

  if (step.kind === "credentials") {
    return (
      <form onSubmit={onCredentials} className="flex flex-col gap-5" noValidate>
        <div className="flex flex-col gap-1">
          <h1 ref={heading} tabIndex={-1} className="text-2xl font-semibold outline-none">
            {t("title")}
          </h1>
          <p className="text-ink-muted">{t("intro")}</p>
        </div>
        {errorBox}
        <Field label={t("username")} required>
          <Input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} />
        </Field>
        <Field label={t("password")} required>
          <PasswordInput name="password" autoComplete="current-password" required />
        </Field>
        <Button type="submit" loading={busy}>
          {t("submit")}
        </Button>
      </form>
    );
  }

  const enrol = step.kind === "enrol";
  return (
    <form
      onSubmit={(e) => void onCode(e, enrol ? "/auth/mfa/enrol/confirm" : "/auth/mfa/verify")}
      className="flex flex-col gap-5"
      noValidate
    >
      <h1 ref={heading} tabIndex={-1} className="text-2xl font-semibold outline-none">
        {enrol ? t("enrolTitle") : t("mfaTitle")}
      </h1>
      {enrol ? <p className="text-ink-muted">{t("enrolIntro")}</p> : null}
      {enrol && step.setup ? (
        <img
          src={step.setup.qrDataUrl}
          alt=""
          width={200}
          height={200}
          className="mx-auto size-48 rounded border border-line"
        />
      ) : null}
      {errorBox}
      <Field label={t("code")} hint={t("mfaHint")} required>
        <Input
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
        />
      </Field>
      <Button type="submit" loading={busy}>
        {t("verify")}
      </Button>
    </form>
  );
}
