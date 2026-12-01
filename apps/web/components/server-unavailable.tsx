import { getTranslations } from "next-intl/server";

/** Shown when the API cannot be reached; never pretends the user is signed out. */
export async function ServerUnavailable() {
  const t = await getTranslations("login");
  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas p-6">
      <div role="alert" className="max-w-md rounded-lg border border-line bg-surface p-6 text-base">
        <p className="mb-4 text-ink">{t("unavailable")}</p>
        <a href="" className="font-semibold text-brand-2 underline">
          {t("retry")}
        </a>
      </div>
    </main>
  );
}
