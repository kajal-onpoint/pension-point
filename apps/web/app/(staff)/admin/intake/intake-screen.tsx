"use client";

import {
  INTAKE_FIELDS,
  mergeIntakeConfig,
  type IntakeConfig,
  type IntakeConfigInput,
  type IntakeFieldRule,
} from "@pp/shared";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  Input,
  PageHeader,
  Skeleton,
  StatusChip,
} from "@pp/ui";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Notice, ReasonDialog, useAdmin, useResource } from "../admin-kit";

interface AdminView {
  baseline: IntakeConfigInput | null;
  tenant: IntakeConfigInput | null;
  merged: IntakeConfig;
  version: number;
  categories: string[];
  documents: { code: string; nameEn: string; nameMr: string | null; mandatoryFor: string[] }[];
}

type Settings = IntakeConfig["settings"];

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const sorted = (xs: string[]) => [...xs].sort();

/** Fields grouped by the section they belong to, in registry order. */
const SECTIONS = INTAKE_FIELDS.reduce<{ section: string; keys: string[] }[]>((acc, f) => {
  const s = f.section === "header" ? "case" : f.section;
  const g = acc.find((x) => x.section === s);
  if (g) g.keys.push(f.key);
  else acc.push({ section: s, keys: [f.key] });
  return acc;
}, []);

/**
 * Settings > Case intake (story 1.10, D-19): which intake fields the case papers show, for which
 * pension categories each is mandatory, the tenant's own wording, a few intake rules and the
 * document checklist matrix. Starts from the Maharashtra baseline; the tenant override holds only
 * what differs. Publishing needs a written reason and is audited.
 */
export function IntakeScreen() {
  const t = useTranslations();
  const { can, call } = useAdmin();
  const cur = useResource<AdminView>("/intake-config");
  const editable = can("config.checklist.edit");
  const [fields, setFields] = useState<Record<string, IntakeFieldRule>>({});
  const [settings, setSettings] = useState<Settings | null>(null);
  const [docs, setDocs] = useState<Record<string, string[]>>({});
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    if (!cur.data) return;
    setFields(cur.data.merged.fields);
    setSettings(cur.data.merged.settings);
    setDocs(Object.fromEntries(cur.data.documents.map((d) => [d.code, d.mandatoryFor])));
  }, [cur.data]);

  const base = useMemo(
    () => (cur.data ? mergeIntakeConfig(cur.data.baseline, null) : null),
    [cur.data],
  );

  if (!cur.data || !settings || !base) return <Skeleton className="h-96" />;
  const view = cur.data;
  const cats = view.categories;

  const fieldName = (k: string) =>
    t.has(`intake.f.${k}`) ? t(`intake.f.${k}` as "intake.title") : k;
  const rule = (k: string): IntakeFieldRule => fields[k] ?? { visible: true, requiredFor: [] };
  const setRule = (k: string, r: Partial<IntakeFieldRule>) =>
    setFields((f) => ({ ...f, [k]: { ...rule(k), ...r } }));
  const toggleCat = (k: string, c: string, on: boolean) => {
    const r = rule(k);
    const current = r.requiredFor.includes("*") ? cats : r.requiredFor;
    const next = on ? [...new Set([...current, c])] : current.filter((x) => x !== c);
    setRule(k, { requiredFor: next.length === cats.length ? ["*"] : next });
  };
  const toggleDoc = (code: string, c: string, on: boolean) => {
    const current = (docs[code] ?? []).includes("*") ? cats : (docs[code] ?? []);
    const next = on ? [...new Set([...current, c])] : current.filter((x) => x !== c);
    setDocs((d) => ({ ...d, [code]: next.length === cats.length ? ["*"] : next }));
  };

  /** The tenant override: only what differs from the baseline. */
  const override = (): IntakeConfigInput => {
    const out: NonNullable<IntakeConfigInput["fields"]> = {};
    for (const [k, r] of Object.entries(fields)) {
      const b = base.fields[k] ?? { visible: true, requiredFor: [] };
      const o: NonNullable<IntakeConfigInput["fields"]>[string] = {};
      if (r.visible !== b.visible) o.visible = r.visible;
      if (!same(sorted(r.requiredFor), sorted(b.requiredFor))) o.requiredFor = r.requiredFor;
      if (r.label?.en)
        o.label = r.label.mr ? { en: r.label.en, mr: r.label.mr } : { en: r.label.en };
      if (Object.keys(o).length) out[k] = o;
    }
    const s: NonNullable<IntakeConfigInput["settings"]> = {};
    for (const key of Object.keys(settings) as (keyof Settings)[])
      if (settings[key] !== base.settings[key]) (s as Record<string, unknown>)[key] = settings[key];
    return {
      ...(Object.keys(out).length ? { fields: out } : {}),
      ...(Object.keys(s).length ? { settings: s } : {}),
    };
  };
  const changedDocs = () =>
    Object.fromEntries(
      view.documents
        .filter((d) => !same(sorted(docs[d.code] ?? []), sorted(d.mandatoryFor)))
        .map((d) => [d.code, docs[d.code] ?? []]),
    );
  const fieldChanged = (k: string) => {
    const r = rule(k);
    const b = base.fields[k] ?? { visible: true, requiredFor: [] };
    return (
      r.visible !== b.visible ||
      !same(sorted(r.requiredFor), sorted(b.requiredFor)) ||
      !!r.label?.en
    );
  };
  const q = filter.trim().toLowerCase();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader eyebrow={t("admin.eyebrow")} title={t("intake.admin.title")} />
      <p className="max-w-3xl text-ink-muted">{t("intake.admin.intro")}</p>

      <Card>
        <CardHeader>
          <CardTitle>{t("intake.admin.settings")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label={t("intake.admin.guardianBelowAge")}>
            <Input
              type="number"
              min={0}
              max={30}
              disabled={!editable}
              value={settings.guardianBelowAge}
              onChange={(e) =>
                setSettings({ ...settings, guardianBelowAge: Number(e.target.value) })
              }
            />
          </Field>
          {(
            ["nominationMustTotal100", "pendingDuesBlockSubmit", "proceedingsBlockSubmit"] as const
          ).map((k) => (
            <label key={k} className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                className="size-5"
                disabled={!editable}
                checked={settings[k]}
                onChange={(e) => setSettings({ ...settings, [k]: e.target.checked })}
              />
              {t(`intake.admin.${k}`)}
            </label>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("intake.admin.fields")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-sm text-ink-muted">{t("intake.admin.fieldsHint")}</p>
          <Field label={t("intake.admin.filter")}>
            <Input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="max-w-sm"
            />
          </Field>
          {SECTIONS.map(({ section, keys }) => {
            const shown = keys.filter(
              (k) => !q || fieldName(k).toLowerCase().includes(q) || k.toLowerCase().includes(q),
            );
            if (!shown.length) return null;
            return (
              <section
                key={section}
                aria-labelledby={`sec-${section}`}
                className="flex flex-col gap-2"
              >
                <h3 id={`sec-${section}`} className="text-lg font-semibold">
                  {t(`intake.sections.${section}` as "intake.title")}
                </h3>
                <div className="overflow-x-auto rounded-md border border-line">
                  <table className="w-full min-w-max text-sm">
                    <caption className="sr-only">
                      {t(`intake.sections.${section}` as "intake.title")}
                    </caption>
                    <thead className="bg-sunken text-left">
                      <tr>
                        <th scope="col" className="px-2 py-2 font-semibold">
                          {t("intake.admin.field")}
                        </th>
                        <th scope="col" className="px-2 py-2 font-semibold">
                          {t("intake.admin.shown")}
                        </th>
                        <th scope="col" className="px-2 py-2 font-semibold">
                          {t("intake.admin.all")}
                        </th>
                        {cats.map((c) => (
                          <th
                            key={c}
                            scope="col"
                            className="w-28 px-3 py-2 align-bottom font-semibold leading-tight"
                          >
                            {t(`wf.category.${c}` as "intake.title")}
                          </th>
                        ))}
                        <th scope="col" className="px-2 py-2 font-semibold">
                          {t("intake.admin.label")}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {shown.map((k) => {
                        const r = rule(k);
                        const all = r.requiredFor.includes("*");
                        const name = fieldName(k);
                        return (
                          <tr key={k} className="border-t border-line align-middle">
                            <th scope="row" className="px-2 py-1 text-left font-normal">
                              <span className="font-medium">{name}</span>
                              {fieldChanged(k) ? (
                                <StatusChip tone="manual" className="ml-2">
                                  {t("intake.admin.changed")}
                                </StatusChip>
                              ) : null}
                            </th>
                            <td className="px-2 py-1">
                              <input
                                type="checkbox"
                                className="size-5"
                                aria-label={`${t("intake.admin.shown")}: ${name}`}
                                disabled={!editable}
                                checked={r.visible}
                                onChange={(e) => setRule(k, { visible: e.target.checked })}
                              />
                            </td>
                            <td className="px-2 py-1">
                              <input
                                type="checkbox"
                                className="size-5"
                                aria-label={`${t("intake.admin.mandatoryFor")} ${t("intake.admin.categoryAll")}: ${name}`}
                                disabled={!editable || !r.visible}
                                checked={all}
                                onChange={(e) =>
                                  setRule(k, { requiredFor: e.target.checked ? ["*"] : [] })
                                }
                              />
                            </td>
                            {cats.map((c) => (
                              <td key={c} className="px-2 py-1">
                                <input
                                  type="checkbox"
                                  className="size-5"
                                  aria-label={`${t("intake.admin.mandatoryFor")} ${t(`wf.category.${c}` as "intake.title")}: ${name}`}
                                  disabled={!editable || !r.visible}
                                  checked={all || r.requiredFor.includes(c)}
                                  onChange={(e) => toggleCat(k, c, e.target.checked)}
                                />
                              </td>
                            ))}
                            <td className="px-2 py-1">
                              <div className="flex gap-1">
                                <Input
                                  aria-label={`${t("intake.admin.label")} (English): ${name}`}
                                  placeholder="English"
                                  disabled={!editable}
                                  className="h-9 w-44"
                                  value={r.label?.en ?? ""}
                                  onChange={(e) =>
                                    setRule(k, {
                                      label: e.target.value
                                        ? { en: e.target.value, mr: r.label?.mr }
                                        : undefined,
                                    })
                                  }
                                />
                                <Input
                                  aria-label={`${t("intake.admin.label")} (मराठी): ${name}`}
                                  placeholder="मराठी"
                                  disabled={!editable || !r.label?.en}
                                  className="h-9 w-44"
                                  value={r.label?.mr ?? ""}
                                  onChange={(e) =>
                                    setRule(k, {
                                      label: {
                                        en: r.label?.en ?? "",
                                        mr: e.target.value || undefined,
                                      },
                                    })
                                  }
                                />
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("intake.admin.documents")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-sm text-ink-muted">{t("intake.admin.documentsHint")}</p>
          <div className="overflow-x-auto rounded-md border border-line">
            <table className="w-full min-w-max text-sm">
              <caption className="sr-only">{t("intake.admin.documents")}</caption>
              <thead className="bg-sunken text-left">
                <tr>
                  <th scope="col" className="px-2 py-2 font-semibold">
                    {t("intake.admin.document")}
                  </th>
                  {cats.map((c) => (
                    <th
                      key={c}
                      scope="col"
                      className="w-28 px-3 py-2 align-bottom font-semibold leading-tight"
                    >
                      {t(`wf.category.${c}` as "intake.title")}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {view.documents.map((d) => {
                  const m = docs[d.code] ?? [];
                  return (
                    <tr key={d.code} className="border-t border-line">
                      <th scope="row" className="px-2 py-1 text-left font-medium">
                        {d.nameEn}
                        {d.nameMr ? <span className="block text-ink-muted">{d.nameMr}</span> : null}
                      </th>
                      {cats.map((c) => (
                        <td key={c} className="px-2 py-1">
                          <input
                            type="checkbox"
                            className="size-5"
                            aria-label={`${d.nameEn}: ${t(`wf.category.${c}` as "intake.title")}`}
                            disabled={!editable}
                            checked={m.includes("*") || m.includes(c)}
                            onChange={(e) => toggleDoc(d.code, c, e.target.checked)}
                          />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {msg ? <Notice kind="ok">{msg}</Notice> : null}
      {editable ? (
        <div>
          <Button onClick={() => setConfirm(true)}>{t("intake.admin.publish")}</Button>
        </div>
      ) : null}
      <ReasonDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={t("intake.admin.publish")}
        description={t("intake.admin.publishHint")}
        confirmLabel={t("intake.admin.publish")}
        onConfirm={async (reason) => {
          const r = await call("/intake-config", {
            method: "PUT",
            body: { config: override(), documents: changedDocs(), version: view.version, reason },
          });
          if (r.ok) {
            setMsg(t("intake.admin.published"));
            void cur.reload();
          }
          return r;
        }}
      />
    </div>
  );
}
