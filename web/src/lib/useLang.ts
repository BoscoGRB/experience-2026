import { useLanguage } from "./LanguageContext";
import type { Language } from "../i18n";

// Thin wrapper kept for the many call sites that only need the current
// language value, not the setter — LanguageContext is the actual source
// (member's stored preference, overridable for the session via the
// visit-pass language pill).
export function useLang(): Language {
  return useLanguage().lang;
}
