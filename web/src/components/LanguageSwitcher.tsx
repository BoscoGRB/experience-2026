import { useLanguage } from "../lib/LanguageContext";
import type { Language } from "../i18n";
import styles from "./LanguageSwitcher.module.css";

const OPTIONS: Language[] = ["en", "nl", "da"];

export default function LanguageSwitcher() {
  const { lang, setLang } = useLanguage();

  return (
    <div className={styles.pill} role="group" aria-label="Language">
      {OPTIONS.map((option) => (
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
