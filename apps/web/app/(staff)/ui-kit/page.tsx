import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DateText,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  ErrorSummary,
  Field,
  Input,
  Money,
  PageHeader,
  Select,
  StageTracker,
  StatusChip,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  Tooltip,
  type StatusTone,
} from "@pp/ui";
import { Check, CornerUpLeft } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

const CHIPS: { tone: StatusTone; key: string }[] = [
  { tone: "draft", key: "draft" },
  { tone: "in-progress", key: "withStage" },
  { tone: "returned", key: "returned" },
  { tone: "overdue", key: "overdue" },
  { tone: "approved", key: "authorized" },
  { tone: "rejected", key: "rejected" },
  { tone: "held", key: "held" },
  { tone: "imported", key: "imported" },
  { tone: "manual", key: "manual" },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">{children}</CardContent>
    </Card>
  );
}

/** Living reference for the shared components (packages/ui), in both languages. */
export default async function UiKitPage() {
  const t = await getTranslations();
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 p-4 sm:p-6">
      <PageHeader eyebrow={t("uiKit.eyebrow")} title={t("uiKit.title")} />
      <p className="max-w-prose text-ink-muted">{t("uiKit.intro")}</p>

      <Section title={t("uiKit.buttons")}>
        <div className="flex flex-wrap gap-2">
          <Button>
            <Check aria-hidden />
            {t("uiKit.primary")}
          </Button>
          <Button variant="secondary">{t("uiKit.secondary")}</Button>
          <Button variant="outline">{t("uiKit.outline")}</Button>
          <Button variant="ghost">{t("uiKit.ghost")}</Button>
          <Button variant="caution">
            <CornerUpLeft aria-hidden />
            {t("uiKit.caution")}
          </Button>
          <Button variant="danger">{t("uiKit.danger")}</Button>
          <Button loading>{t("uiKit.loading")}</Button>
          <Button size="sm" variant="outline">
            {t("uiKit.outline")} · sm
          </Button>
        </div>
      </Section>

      <Section title={t("uiKit.chips")}>
        <div className="flex flex-wrap gap-2">
          {CHIPS.map((c) => (
            <StatusChip key={c.tone} tone={c.tone}>
              {c.key === "withStage"
                ? t("status.withStage", { stage: t("stages.hod") })
                : t(`status.${c.key}`)}
            </StatusChip>
          ))}
        </div>
      </Section>

      <Section title={t("uiKit.money")}>
        <div className="flex flex-wrap items-start gap-8">
          <Money amount="1088760" paise={false} words />
          <Money amount="115175273.50" />
          <Money amount="-2500.00" signed />
          <DateText value="2026-11-30" />
        </div>
        <p className="text-sm">
          {t("uiKit.glossary")}:{" "}
          <Tooltip content={t("uiKit.dcrgMeaning")}>
            <button
              type="button"
              className="font-semibold text-brand-2 underline decoration-dotted underline-offset-4"
            >
              {t("uiKit.dcrg")}
            </button>
          </Tooltip>
        </p>
      </Section>

      <Section title={t("uiKit.form")}>
        <ErrorSummary
          title={t("uiKit.formError")}
          errors={[{ fieldId: "kit-dob", message: t("uiKit.dobError") }]}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("uiKit.employeeName")} required>
            <Input defaultValue="Sunita R. Kale" autoComplete="off" />
          </Field>
          <Field
            id="kit-dob"
            label={t("uiKit.dob")}
            hint={t("uiKit.dateHint")}
            error={t("uiKit.dobError")}
            required
          >
            <Input defaultValue="31/02/1966" inputMode="numeric" />
          </Field>
          <Field label={t("uiKit.category")}>
            <Select defaultValue="superannuation">
              <option value="superannuation">{t("cases.superannuation")}</option>
              <option value="family">{t("cases.family")}</option>
              <option value="voluntary">{t("cases.voluntary")}</option>
            </Select>
          </Field>
          <Field label={t("uiKit.remarks")}>
            <Textarea />
          </Field>
        </div>
      </Section>

      <Section title={t("uiKit.tabs")}>
        <Tabs defaultValue="basic">
          <TabsList aria-label={t("uiKit.tabs")}>
            <TabsTrigger value="basic" status="complete" statusLabel={t("uiKit.complete")}>
              {t("uiKit.tabBasic")}
            </TabsTrigger>
            <TabsTrigger value="pay" status="error" statusLabel={t("uiKit.hasErrors")}>
              {t("uiKit.tabPay")}
            </TabsTrigger>
            <TabsTrigger value="family" status="incomplete" statusLabel={t("uiKit.incomplete")}>
              {t("uiKit.tabFamily")}
            </TabsTrigger>
            <TabsTrigger value="calc">{t("uiKit.tabCalc")}</TabsTrigger>
          </TabsList>
          {["basic", "pay", "family", "calc"].map((v) => (
            <TabsContent key={v} value={v}>
              <p className="text-ink-muted">{t("uiKit.tabBody")}</p>
            </TabsContent>
          ))}
        </Tabs>
      </Section>

      <Section title={t("uiKit.tracker")}>
        <StageTracker
          label={t("stages.label")}
          stages={[
            { key: "clerk", label: t("stages.clerk"), state: "done" },
            { key: "hod", label: t("stages.hod"), state: "done" },
            {
              key: "audit",
              label: t("stages.audit"),
              state: "current",
              meta: t("stages.days", { count: 4 }),
            },
            { key: "cafo", label: t("stages.cafo"), state: "upcoming" },
          ]}
        />
      </Section>

      <Section title={t("uiKit.dialog")}>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="caution" className="self-start">
              {t("uiKit.openDialog")}
            </Button>
          </DialogTrigger>
          <DialogContent
            title={t("uiKit.dialogTitle")}
            description={t("uiKit.dialogBody")}
            closeLabel={t("common.close")}
          >
            <Field label={t("cases.remark")} required>
              <Textarea />
            </Field>
            <div className="flex justify-end gap-2">
              <DialogClose asChild>
                <Button variant="ghost">{t("uiKit.cancel")}</Button>
              </DialogClose>
              <Button variant="caution">{t("cases.return")}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </Section>
    </div>
  );
}
