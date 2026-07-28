import en from "./en.json";
import nl from "./nl.json";
import da from "./da.json";
import no from "./no.json";

export type Language = "en" | "nl" | "da" | "no";
export const LANGUAGES: Language[] = ["en", "nl", "da", "no"];
export const translations: Record<Language, Record<string, string>> = { en, nl, da, no };

export function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && (LANGUAGES as string[]).includes(value);
}

// Driven by the member's stored `language` field (from their Firestore
// profile), optionally overridden for the session — see LanguageContext.
export function t(lang: Language, key: string): string {
  return translations[lang]?.[key] ?? translations.en[key] ?? key;
}
