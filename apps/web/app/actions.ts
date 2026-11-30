"use server";

import { cookies } from "next/headers";
import { isLanguage, LOCALE_COOKIE } from "../i18n/locale";

/** Save the staff member's language choice for a year. */
export async function setLocale(locale: string): Promise<void> {
  if (!isLanguage(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
}
