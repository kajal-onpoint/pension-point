"use client";

/**
 * Shared pieces for the tenant admin screens (stories 1.1-1.3): the admin context (tenant code
 * and the session's permissions), a small fetch hook, error text and the written-reason dialog.
 * The API checks every call; the permissions here only decide what is shown.
 */
import { Button, Dialog, DialogContent, Field, Textarea } from "@pp/ui";
import { useTranslations } from "next-intl";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { api, type ApiResult } from "../../../lib/api-client";

interface AdminContextValue {
  tenantCode: string;
  permissions: ReadonlySet<string>;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({
  tenantCode,
  permissions,
  children,
}: {
  tenantCode: string;
  permissions: string[];
  children: ReactNode;
}) {
  return (
    <AdminContext.Provider value={{ tenantCode, permissions: new Set(permissions) }}>
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin outside AdminProvider");
  const call = useCallback(
    <T,>(path: string, init?: { method?: "GET" | "POST" | "PUT" | "DELETE"; body?: unknown }) =>
      api<T>(ctx.tenantCode, path, init),
    [ctx.tenantCode],
  );
  return { ...ctx, can: (p: string) => ctx.permissions.has(p), call };
}

/** GET a resource; `reload` fetches again after a write. */
export function useResource<T>(path: string) {
  const { call } = useAdmin();
  const [state, setState] = useState<{ data: T | null; error: unknown; loading: boolean }>({
    data: null,
    error: null,
    loading: true,
  });
  const reload = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    try {
      const r = await call<T>(path);
      setState(
        r.ok
          ? { data: r.body, error: null, loading: false }
          : { data: null, error: r.body, loading: false },
      );
    } catch (e) {
      setState({ data: null, error: e, loading: false });
    }
  }, [call, path]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { ...state, reload };
}

/** A translated message for an API error body ({code, message, details}). */
export function useErrorText() {
  const t = useTranslations();
  return (body: unknown): string => {
    const b = body as {
      message?: string;
      details?: { fields?: { path: string; message: string }[]; issues?: { code: string }[] };
    } | null;
    const parts: string[] = [];
    const key = b?.message;
    parts.push(key && t.has(key) ? t(key) : t("errors.generic"));
    for (const i of b?.details?.issues ?? []) {
      const k = `errors.${i.code}`;
      if (t.has(k)) parts.push(t(k));
    }
    for (const f of b?.details?.fields ?? []) {
      const k = f.message.startsWith("errors.") ? f.message : `errors.${f.message}`;
      parts.push(`${f.path}: ${t.has(k) ? t(k) : f.message}`);
    }
    return parts.join(" ");
  };
}

/** Inline result line under a form or table. */
export function Notice({ kind, children }: { kind: "ok" | "error"; children: ReactNode }) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={
        kind === "error"
          ? "rounded-md border border-status-bad bg-surface px-3 py-2 text-status-bad"
          : "rounded-md border border-status-ok bg-surface px-3 py-2 text-status-ok"
      }
    >
      {children}
    </p>
  );
}

/**
 * Asks for the written reason the API requires for disabling, ending, rejecting and other
 * sensitive changes (CLAUDE.md §2.7), then runs `onConfirm`. The result is shown in the dialog.
 */
export function ReasonDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  danger,
  extra,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  confirmLabel: string;
  danger?: boolean;
  extra?: ReactNode;
  onConfirm: (reason: string) => Promise<ApiResult<unknown>>;
}) {
  const t = useTranslations();
  const errorText = useErrorText();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setReason("");
      setError(null);
    }
  }, [open]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (reason.trim().length < 5) {
      setError(t("errors.common.reasonRequired"));
      return;
    }
    setBusy(true);
    try {
      const r = await onConfirm(reason.trim());
      if (r.ok) onOpenChange(false);
      else setError(errorText(r.body));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={title}
        {...(description ? { description } : {})}
        closeLabel={t("common.close")}
      >
        <form onSubmit={submit} className="flex flex-col gap-4">
          {extra}
          <Field
            label={t("admin.reason")}
            hint={t("admin.reasonHint")}
            required
            error={error ?? undefined}
          >
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              {t("admin.cancel")}
            </Button>
            <Button type="submit" variant={danger ? "danger" : "primary"} loading={busy}>
              {confirmLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Labels for DataTable in the admin screens. */
export function useTableLabels(caption: string) {
  const t = useTranslations();
  return {
    caption,
    empty: t("admin.empty"),
    columns: t("cases.columns"),
    sortAscending: t("cases.sortAsc"),
    sortDescending: t("cases.sortDesc"),
  };
}

/** Bilingual name: Marathi when the UI is in Marathi and one is set. */
export function useBilingual() {
  const t = useTranslations();
  const mr = t("admin.localeCode") === "mr";
  return (en: string, mrName: string | null | undefined) => (mr && mrName ? mrName : en);
}
