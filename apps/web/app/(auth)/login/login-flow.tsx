"use client";

import type { LoginResponse, LoginStatus, MfaEnrolmentDone, MfaEnrolmentStart } from "@pp/shared";
import { Button, ErrorSummary, Field, Input } from "@pp/ui";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { PasswordInput } from "../../../components/password-input";
import { api } from "../../../lib/api-client";

type Step =
  | { kind: "checking" }
  | { kind: "credentials" }
  | { kind: "mfa"; recovery: boolean }
  | { kind: "enrol"; setup: MfaEnrolmentStart | null }
  | { kind: "recovery-codes"; codes: string[]; then: LoginStatus }
  | { kind: "password" }
  | { kind: "step-up" }
  | { kind: "invite" };

export interface LoginFlowProps {
  tenantCode: string;
  next: string;
  /** Set by the staff layout when the session owes a password change or MFA step-up. */
  initial?: "password" | "step-up" | "expired" | "invite";
}

/**
 * Staff sign-in (PP-0-2): password → (MFA enrolment | TOTP / recovery code) → optional forced
 * password change → back to where the user was going. The API holds all session state in
 * httpOnly cookies; this component only drives the steps.
 */
export function LoginFlow({ tenantCode, next, initial }: LoginFlowProps) {
  const t = useTranslations();
  const router = useRouter();
  const [step, setStep] = useState<Step>(
    initial === "password"
      ? { kind: "password" }
      : initial === "step-up"
        ? { kind: "step-up" }
        : initial === "invite"
          ? { kind: "invite" }
          : { kind: "checking" },
  );
  const [error, setError] = useState<string | null>(
    initial === "expired" ? t("login.sessionEnded") : null,
  );
  const [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  const done = () => {
    router.replace(next);
    router.refresh();
  };

  // A still-valid refresh cookie means the access token simply expired: go straight back.
  useEffect(() => {
    if (step.kind !== "checking") return;
    let cancelled = false;
    void api(tenantCode, "/auth/refresh", { method: "POST" })
      .then((r) => {
        if (cancelled) return;
        const code = (r.body as { code?: string } | null)?.code;
        if (r.ok || r.status === 204 || code === "auth.refreshRace") done();
        else setStep({ kind: "credentials" });
      })
      .catch(() => !cancelled && setStep({ kind: "credentials" }));
    return () => {
      cancelled = true;
    };
  }, []);

  // Move focus to each new step's heading for keyboard and screen-reader users.
  useEffect(() => {
    if (step.kind !== "checking") heading.current?.focus();
  }, [step.kind]);

  function messageOf(body: unknown): string {
    const key = (body as { message?: string } | null)?.message;
    return key && t.has(key) ? t(key) : t("errors.generic");
  }

  async function run<T>(fn: () => Promise<{ ok: boolean; status: number; body: T }>) {
    setBusy(true);
    setError(null);
    try {
      const r = await fn();
      if (!r.ok) setError(messageOf(r.body));
      return r;
    } catch {
      setError(t("login.unavailable"));
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function follow(status: LoginStatus) {
    switch (status) {
      case "OK":
        return done();
      case "MFA_REQUIRED":
        return setStep({ kind: "mfa", recovery: false });
      case "PASSWORD_CHANGE_REQUIRED":
        return setStep({ kind: "password" });
      case "MFA_ENROLMENT_REQUIRED": {
        setStep({ kind: "enrol", setup: null });
        const r = await run(() =>
          api<MfaEnrolmentStart>(tenantCode, "/auth/mfa/enrol/start", { method: "POST" }),
        );
        if (r?.ok) setStep({ kind: "enrol", setup: r.body });
        return;
      }
    }
  }

  async function onCredentials(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const r = await run(() =>
      api<LoginResponse>(tenantCode, "/auth/login", {
        method: "POST",
        body: {
          username: String(f.get("username") ?? ""),
          password: String(f.get("password") ?? ""),
        },
      }),
    );
    if (r?.ok) await follow(r.body.status);
  }

  async function onMfa(e: FormEvent<HTMLFormElement>, recovery: boolean) {
    e.preventDefault();
    const value = String(new FormData(e.currentTarget).get("code") ?? "").trim();
    const r = await run(() =>
      api<LoginResponse>(tenantCode, "/auth/mfa/verify", {
        method: "POST",
        body: recovery ? { recoveryCode: value } : { code: value },
      }),
    );
    if (r?.ok) await follow(r.body.status);
  }

  async function onEnrol(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get("code") ?? "").trim();
    const r = await run(() =>
      api<MfaEnrolmentDone>(tenantCode, "/auth/mfa/enrol/confirm", {
        method: "POST",
        body: { code },
      }),
    );
    if (r?.ok)
      setStep({ kind: "recovery-codes", codes: r.body.recoveryCodes, then: r.body.status });
  }

  async function onPassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const newPassword = String(f.get("newPassword") ?? "");
    if (newPassword !== String(f.get("confirmPassword") ?? "")) {
      setError(t("login.passwordMismatch"));
      return;
    }
    const r = await run(() =>
      api(tenantCode, "/auth/password", {
        method: "POST",
        body: { currentPassword: String(f.get("currentPassword") ?? ""), newPassword },
      }),
    );
    if (r?.ok) done();
  }

  async function onInvite(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const token = window.location.hash.slice(1);
    if (!token) {
      setError(t("login.inviteMissing"));
      return;
    }
    const f = new FormData(e.currentTarget);
    const password = String(f.get("newPassword") ?? "");
    if (password !== String(f.get("confirmPassword") ?? "")) {
      setError(t("login.passwordMismatch"));
      return;
    }
    const r = await run(() =>
      api<LoginResponse>(tenantCode, "/auth/invites/accept", {
        method: "POST",
        body: { token, password },
      }),
    );
    if (r?.ok) {
      // The link is spent: drop the token from the address bar and history.
      window.history.replaceState(null, "", window.location.pathname);
      await follow(r.body.status);
    }
  }

  async function onStepUp() {
    await run(() => api(tenantCode, "/auth/logout", { method: "POST" }));
    setError(null);
    setStep({ kind: "credentials" });
  }

  const errorBox = error ? (
    <ErrorSummary
      title={t("login.errorTitle")}
      errors={[{ fieldId: "login-step", message: error }]}
    />
  ) : null;

  const frame = (title: string, intro: ReactNode, body: ReactNode) => (
    <section id="login-step" className="flex flex-col gap-5" aria-busy={busy || undefined}>
      <div className="flex flex-col gap-2">
        <h1 ref={heading} tabIndex={-1} className="text-2xl font-semibold text-ink outline-none">
          {title}
        </h1>
        {intro ? <p className="text-base text-ink-muted">{intro}</p> : null}
      </div>
      {errorBox}
      {body}
    </section>
  );

  switch (step.kind) {
    case "checking":
      return (
        <p role="status" className="text-base text-ink-muted">
          {t("login.working")}
        </p>
      );

    case "credentials":
      return frame(
        t("login.title"),
        null,
        <form className="flex flex-col gap-4" onSubmit={onCredentials} noValidate>
          <Field label={t("login.username")} required>
            <Input
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
            />
          </Field>
          <Field label={t("login.password")} required>
            <PasswordInput name="password" autoComplete="current-password" required />
          </Field>
          <Button type="submit" disabled={busy}>
            {busy ? t("login.working") : t("login.submit")}
          </Button>
        </form>,
      );

    case "mfa":
      return frame(
        t("login.mfaTitle"),
        step.recovery ? t("login.recoveryHint") : t("login.mfaHint"),
        <form
          key={String(step.recovery)}
          className="flex flex-col gap-4"
          onSubmit={(e) => onMfa(e, step.recovery)}
          noValidate
        >
          <Field label={step.recovery ? t("login.recoveryCode") : t("login.code")} required>
            {step.recovery ? (
              <Input
                name="code"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                required
              />
            ) : (
              <Input
                name="code"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                autoComplete="one-time-code"
                required
              />
            )}
          </Field>
          <Button type="submit" disabled={busy}>
            {busy ? t("login.working") : t("login.verify")}
          </Button>
          <Button
            type="button"
            variant="link"
            onClick={() => setStep({ kind: "mfa", recovery: !step.recovery })}
          >
            {step.recovery ? t("login.useCode") : t("login.useRecovery")}
          </Button>
        </form>,
      );

    case "enrol":
      return frame(
        t("login.enrolTitle"),
        t("login.enrolIntro"),
        step.setup ? (
          <form className="flex flex-col gap-4" onSubmit={onEnrol} noValidate>
            <p className="text-base text-ink">{t("login.enrolScan")}</p>
            <img
              src={step.setup.qrDataUrl}
              alt=""
              width={200}
              height={200}
              className="self-center rounded-md border border-line bg-white p-2"
            />
            <p className="text-sm text-ink-muted">
              {t("login.enrolManual")}{" "}
              <code className="break-all font-mono text-ink">{step.setup.secret}</code>
            </p>
            <Field label={t("login.enrolConfirm")} required>
              <Input
                name="code"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                autoComplete="one-time-code"
                required
              />
            </Field>
            <Button type="submit" disabled={busy}>
              {busy ? t("login.working") : t("login.enrolSubmit")}
            </Button>
          </form>
        ) : (
          <p role="status" className="text-base text-ink-muted">
            {t("login.working")}
          </p>
        ),
      );

    case "recovery-codes":
      return (
        <RecoveryCodes
          codes={step.codes}
          onContinue={() => follow(step.then)}
          headingRef={heading}
        />
      );

    case "password":
      return frame(
        t("login.passwordTitle"),
        t("login.passwordIntro"),
        <form className="flex flex-col gap-4" onSubmit={onPassword} noValidate>
          <Field label={t("login.currentPassword")} required>
            <PasswordInput name="currentPassword" autoComplete="current-password" required />
          </Field>
          <Field label={t("login.newPassword")} hint={t("login.passwordRules")} required>
            <PasswordInput name="newPassword" autoComplete="new-password" required />
          </Field>
          <Field label={t("login.confirmPassword")} required>
            <PasswordInput name="confirmPassword" autoComplete="new-password" required />
          </Field>
          <Button type="submit" disabled={busy}>
            {busy ? t("login.working") : t("login.passwordSubmit")}
          </Button>
        </form>,
      );

    case "invite":
      return frame(
        t("login.inviteTitle"),
        t("login.inviteIntro"),
        <form className="flex flex-col gap-4" onSubmit={onInvite} noValidate>
          <Field label={t("login.newPassword")} hint={t("login.passwordRules")} required>
            <PasswordInput name="newPassword" autoComplete="new-password" required />
          </Field>
          <Field label={t("login.confirmPassword")} required>
            <PasswordInput name="confirmPassword" autoComplete="new-password" required />
          </Field>
          <Button type="submit" disabled={busy}>
            {busy ? t("login.working") : t("login.inviteSubmit")}
          </Button>
        </form>,
      );

    case "step-up":
      return frame(
        t("login.stepUpTitle"),
        t("login.stepUpIntro"),
        <Button type="button" onClick={onStepUp} disabled={busy}>
          {t("login.stepUpSubmit")}
        </Button>,
      );
  }
}

function RecoveryCodes({
  codes,
  onContinue,
  headingRef,
}: {
  codes: string[];
  onContinue: () => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const t = useTranslations("login");
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-semibold text-ink outline-none">
          {t("recoveryTitle")}
        </h1>
        <p className="text-base text-ink-muted">{t("recoveryIntro")}</p>
      </div>
      <ul className="grid grid-cols-2 gap-2 rounded-md border border-line bg-sunken p-4 font-mono text-base">
        {codes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <Button
        type="button"
        variant="outline"
        onClick={() =>
          void navigator.clipboard.writeText(codes.join("\n")).then(() => setCopied(true))
        }
      >
        {copied ? t("copied") : t("copy")}
      </Button>
      <label className="flex min-h-11 items-center gap-3 text-base text-ink">
        <input
          type="checkbox"
          className="size-5"
          checked={saved}
          onChange={(e) => setSaved(e.target.checked)}
        />
        {t("recoverySaved")}
      </label>
      <Button type="button" disabled={!saved} onClick={onContinue}>
        {t("continue")}
      </Button>
    </section>
  );
}
