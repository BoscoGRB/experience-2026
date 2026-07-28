import { useLanguage } from "../lib/LanguageContext";
import { LANGUAGES, type Language } from "../i18n";
import styles from "./LanguageSwitcher.module.css";

// Default (restricted) behavior: at most 2 options — the member's own
// assigned language plus English, never all 4 at once. An English-assigned
// member has nothing to switch between, so the switcher hides entirely
// rather than showing a lone dead button. Based on the member's stored
// `baseLang`, not the currently active (possibly overridden) `lang`, so
// switching to EN and back doesn't change which options are offered.
function optionsFor(baseLang: Language): Language[] {
  return baseLang === "en" ? ["en"] : [baseLang, "en"];
}

export default function LanguageSwitcher({
  showAllLanguages = false,
  // "header" restyles the pill for the dark navy ScreenHeader gradient,
  // matching the theme toggle sitting next to it; "default" is the
  // light-page treatment used on the visit pass.
  variant = "default",
}: {
  showAllLanguages?: boolean;
  variant?: "default" | "header";
}) {
  const { lang, baseLang, setLang } = useLanguage();
  const options = showAllLanguages ? LANGUAGES : optionsFor(baseLang);

  if (options.length < 2) return null;

  return (
    <div
      className={`${styles.pill} ${variant === "header" ? styles.pillHeader : ""}`}
      role="group"
      aria-label="Language"
    >
      {options.map((option) => (
        <button
          key={option}
          type="button"
          className={option === lang ? styles.optionActive : styles.option}
          aria-pressed={option === lang}
          onClick={() => setLang(option)}
        >
          {option.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
