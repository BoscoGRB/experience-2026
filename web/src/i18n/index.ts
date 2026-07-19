import en from "./en.json";
import nl from "./nl.json";
import da from "./da.json";

export type Language = "en" | "nl" | "da";
export const translations: Record<Language, Record<string, string>> = { en, nl, da };

// Wired up to the member's stored `language` field (from their Firestore
// profile) once the auth/session flow lands — no client-side override.
export function t(lang: Language, key: string): string {
  return translations[lang]?.[key] ?? translations.en[key] ?? key;
}
