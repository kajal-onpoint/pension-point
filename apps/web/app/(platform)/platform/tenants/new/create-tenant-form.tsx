"use client";

import {
  BODY_TYPES,
  createTenantRequestSchema,
  type PlatformTenantInvite,
  type PlatformTenantSummary,
} from "@pp/shared";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DEFAULT_BRANDING,
  ErrorSummary,
  Field,
  Input,
  PageHeader,
  Select,
  type TenantBranding,
} from "@pp/ui";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRef, useState, type FormEvent } from "react";
import {
  BrandingEditor,
  useBrandingIssues,
} from "../../../../../components/platform/branding-editor";
import { InviteLink } from "../../../../../components/platform/invite-link";
import { platformApi, toPlatformLogin } from "../../../../../lib/platform-api";
import { useApiMessage } from "../../../../../lib/platform-messages";

type FieldKey =
  | "code"
  | "name_en"
  | "name_mr"
  | "type"
  | "district"
  | "adminName"
  | "adminUsername"
  | "adminEmail";

const FIELD_ID: Record<FieldKey, string> = {
  code: "t-code",
  name_en: "t-name-en",
  name_mr: "t-name-mr",
  type: "t-type",
  district: "t-district",
  adminName: "a-name",
  adminUsername: "a-username",
  adminEmail: "a-email",
};

/** Maps a zod issue path from createTenantRequestSchema to a form field. */
function fieldOf(path: (string | number)[]): FieldKey | null {
  const [group, key] = path;
  if (group === "tenant" && typeof key === "string" && key in FIELD_ID) return key as FieldKey;
  if (group === "firstAdmin") {
    if (key === "name") return "adminName";
    if (key === "username") return "adminUsername";
    if (key === "email") return "adminEmail";
  }
  return null;
}

type Created = PlatformTenantSummary & { firstAdminInvite: PlatformTenantInvite };

/** PP-1-1: create a tenant on the Maharashtra baseline and invite its first Tenant Admin. */
export function CreateTenantForm() {
  const t = useTranslations("platformConsole");
  const messageOf = useApiMessage();
  const [branding, setBranding] = useState<TenantBranding>(DEFAULT_BRANDING);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<Created | null>(null);
  const brandingIssues = useBrandingIssues(branding);
  const summaryRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);

  function messageFor(k: FieldKey, code: string): string {
    if (code === "too_small" && k !== "code") return t("create.required");
    if (k === "code") return t("create.codeInvalid");
    if (k === "adminEmail") return t("create.emailInvalid");
    if (k === "adminUsername") return t("create.usernameInvalid");
    return t("create.required");
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) ?? "").trim();
    const body = {
      tenant: {
        code: s("code").toUpperCase(),
        name_en: s("name_en"),
        name_mr: s("name_mr"),
        type: s("type"),
        district: s("district"),
        default_lang: s("default_lang") || "en",
        fy_start_month: 4,
        branding,
      },
      firstAdmin: { name: s("adminName"), username: s("adminUsername"), email: s("adminEmail") },
    };
    setApiError(null);
    const parsed = createTenantRequestSchema.safeParse(body);
    const next: Partial<Record<FieldKey, string>> = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const k = fieldOf(issue.path as (string | number)[]);
        if (k && !next[k]) next[k] = messageFor(k, issue.code);
      }
    }
    setErrors(next);
    if (Object.keys(next).length > 0 || Object.keys(brandingIssues).length > 0 || !parsed.success) {
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    setBusy(true);
    try {
      const r = await platformApi<Created>("/tenants", { method: "POST", body: parsed.data });
      if (r.status === 401) return toPlatformLogin();
      if (r.ok) {
        setCreated(r.body);
        requestAnimationFrame(() => doneRef.current?.focus());
      } else {
        setApiError(messageOf(r.body));
        if ((r.body as { code?: string } | null)?.code === "tenant.code_taken") {
          setErrors({ code: messageOf(r.body) });
        }
      }
    } catch {
      setApiError(messageOf(null));
    } finally {
      setBusy(false);
    }
  }

  if (created) {
    return (
      <div className="flex max-w-3xl flex-col gap-5 p-4 sm:p-6">
        <h1 ref={doneRef} tabIndex={-1} className="text-2xl font-semibold outline-none">
          {t("create.created", { name: created.nameEn })}
        </h1>
        <p className="text-ink-muted">{t("create.createdIntro")}</p>
        <InviteLink code={created.code} invite={created.firstAdminInvite} />
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href={`/platform/tenants/${created.id}`}>{t("create.openCorporation")}</Link>
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setCreated(null);
              setBranding(DEFAULT_BRANDING);
            }}
          >
            {t("create.createAnother")}
          </Button>
        </div>
      </div>
    );
  }

  const summary = Object.entries(errors).map(([k, message]) => ({
    fieldId: FIELD_ID[k as FieldKey],
    message: message!,
  }));
  for (const [k, message] of Object.entries(brandingIssues)) {
    summary.push({
      fieldId: `brand-${k}`,
      message: `${t(`colour.${k}` as "colour.primary")}: ${message}`,
    });
  }

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6">
      <PageHeader
        eyebrow={
          <Link href="/platform" className="text-brand-2 underline-offset-4 hover:underline">
            {t("back")}
          </Link>
        }
        title={t("create.title")}
      />
      <p className="max-w-3xl text-ink-muted">{t("create.intro")}</p>
      <form
        onSubmit={(e) => void onSubmit(e)}
        onInput={(e) => {
          // Clear a field's message as soon as it is edited.
          const name = (e.target as HTMLInputElement).name as FieldKey;
          if (name in errors) setErrors(({ [name]: _gone, ...rest }) => rest);
        }}
        noValidate
        className="flex max-w-5xl flex-col gap-5"
      >
        {summary.length > 0 ? (
          <div ref={summaryRef} tabIndex={-1} className="outline-none">
            <ErrorSummary title={t("create.errorsTitle")} errors={summary} />
          </div>
        ) : null}
        {apiError && summary.length === 0 ? (
          <p role="alert" className="rounded-md border border-status-bad p-3 text-status-bad">
            {apiError}
          </p>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>{t("create.identity")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field
              label={t("create.code")}
              hint={t("create.codeHint")}
              error={errors.code}
              required
              id={FIELD_ID.code}
            >
              <Input
                name="code"
                maxLength={10}
                autoCapitalize="characters"
                spellCheck={false}
                className="uppercase"
              />
            </Field>
            <Field label={t("create.type")} error={errors.type} required id={FIELD_ID.type}>
              <Select name="type" defaultValue="MUNICIPAL_CORPORATION">
                {BODY_TYPES.map((b) => (
                  <option key={b} value={b}>
                    {t(`bodyType.${b}`)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("create.nameEn")} error={errors.name_en} required id={FIELD_ID.name_en}>
              <Input name="name_en" maxLength={120} />
            </Field>
            <Field label={t("create.nameMr")} error={errors.name_mr} required id={FIELD_ID.name_mr}>
              <Input name="name_mr" maxLength={120} lang="mr" />
            </Field>
            <Field
              label={t("create.district")}
              error={errors.district}
              required
              id={FIELD_ID.district}
            >
              <Input name="district" maxLength={60} />
            </Field>
            <Field label={t("create.defaultLang")} id="t-lang">
              <Select name="default_lang" defaultValue="en">
                <option value="en">{t("create.langEn")}</option>
                <option value="mr">{t("create.langMr")}</option>
              </Select>
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("create.admin")}</CardTitle>
            <p className="text-ink-muted">{t("create.adminHint")}</p>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field
              label={t("create.adminName")}
              error={errors.adminName}
              required
              id={FIELD_ID.adminName}
            >
              <Input name="adminName" maxLength={120} autoComplete="off" />
            </Field>
            <Field
              label={t("create.adminUsername")}
              hint={t("create.adminUsernameHint")}
              error={errors.adminUsername}
              required
              id={FIELD_ID.adminUsername}
            >
              <Input
                name="adminUsername"
                maxLength={64}
                autoCapitalize="none"
                spellCheck={false}
                autoComplete="off"
              />
            </Field>
            <Field
              label={t("create.adminEmail")}
              error={errors.adminEmail}
              required
              id={FIELD_ID.adminEmail}
            >
              <Input name="adminEmail" type="email" maxLength={254} autoComplete="off" />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("create.branding")}</CardTitle>
            <p className="text-ink-muted">{t("create.brandingHint")}</p>
          </CardHeader>
          <CardContent>
            <BrandingEditor value={branding} onChange={setBranding} idPrefix="brand" />
          </CardContent>
        </Card>

        <div>
          <Button type="submit" loading={busy}>
            {t("create.submit")}
          </Button>
        </div>
      </form>
    </div>
  );
}
