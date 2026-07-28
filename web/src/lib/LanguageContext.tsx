import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useAuth } from "./AuthContext";
import { isLanguage, type Language } from "../i18n";

const STORAGE_KEY = "issyLanguageOverride";

type LanguageState = {
  lang: Language;
  // The member's actual stored preference, regardless of any session
  // override — this is what the switcher's available options are based on
  // (see LanguageSwitcher), not the currently active `lang`.
  baseLang: Language;
  setLang: (lang: Language) => void;
};

const LanguageContext = createContext<LanguageState | null>(null);

function readOverride(): Language | null {
  if (typeof window === "undefined") return null;
  const stored = sessionStorage.getItem(STORAGE_KEY);
  return isLanguage(stored) ? stored : null;
}

// Defaults to the member's stored profile language. A manual switch (the
// visit-pass pill) is kept only for the rest of this browser session
// (sessionStorage, same pattern as ThemeContext) — it never writes back to
// the member's Firestore profile, which stays the source of truth for the
// next fresh login.
export function LanguageProvider({ children }: { children: ReactNode }) {
  const { member } = useAuth();
  const [override, setOverride] = useState<Language | null>(readOverride);

  useEffect(() => {
    if (override) sessionStorage.setItem(STORAGE_KEY, override);
  }, [override]);

  const baseLang = isLanguage(member?.language) ? member.language : "en";
  const lang = override ?? baseLang;

  return <LanguageContext.Provider value={{ lang, baseLang, setLang: setOverride }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
