import Sanscript from "@indic-transliteration/sanscript";

/** Strip a trailing halant (्) that ITRANS often adds on the last consonant of a token. */
function trimHalant(word: string): string {
  return word.replace(/\u094D+$/u, "");
}

/**
 * Phonetic Latin → Devanagari suggestion for service-book name (ITRANS).
 * Intentionally conservative: returns "" when the value is not plain ASCII letters.
 */
export function suggestMarathiNameFromEnglish(english: string): string {
  const trimmed = english.trim();
  if (!trimmed) return "";
  if (!/^[\sA-Za-z.\-']+$/.test(trimmed)) return "";

  const parts = trimmed.split(/\s+/).filter(Boolean);
  const out = parts.map((part) => {
    const key = part.toLowerCase().replace(/[^a-z]/g, "");
    if (!key) return "";
    try {
      return trimHalant(Sanscript.t(key, "itrans", "devanagari"));
    } catch {
      return "";
    }
  });

  return out.filter(Boolean).join(" ");
}