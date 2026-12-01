import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { getTenantShell } from "../lib/tenant";
import { isLanguage, LOCALE_COOKIE } from "./locale";

/**
 * Locale comes from the user's choice (cookie), else the tenant's default language. The
 * subdomain already identifies the tenant, so locale is not part of the URL.
 */
export default getRequestConfig(async () => {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = isLanguage(saved)
    ? saved
    : (await getTenantShell((await headers()).get("host"))).defaultLang;
  const base = (await import(`../messages/${locale}.json`)).default;
  // The platform console keeps its strings in their own file (messages/platform/*.json).
  const platformConsole = (await import(`../messages/platform/${locale}.json`)).default;
  const messages = { ...base, platformConsole };
  return { locale, messages, timeZone: "Asia/Kolkata" };
});
