import { LANGUAGES, type Language } from "@pp/shared";

/** Cookie holding the staff member's language. Moves to the user profile with auth (0.4). */
export const LOCALE_COOKIE = "pp_locale";

export function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && (LANGUAGES as readonly string[]).includes(value);
}
