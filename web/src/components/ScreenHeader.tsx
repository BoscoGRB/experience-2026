import type { ReactNode } from "react";
import { useTheme } from "../lib/ThemeContext";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import { SunIcon, MoonIcon } from "../icons";
import heartBanner from "../assets/iss-heart-banner.png";
import issLogo from "../assets/iss-125-logo.png";
import styles from "./ScreenHeader.module.css";

// The permanent app-wide chrome: dark gradient header (banner + 125 logo +
// dark-mode toggle, identical position/treatment on every screen), an
// optional white card floating over its bottom edge for key info, and the
// scrollable body below. Replaces the bare <main> every screen used to
// render directly.
export default function ScreenHeader({
  title,
  subtitle,
  floatingCard,
  children,
}: {
  title: string;
  subtitle?: string;
  floatingCard?: ReactNode;
  children?: ReactNode;
}) {
  const { theme, toggleTheme } = useTheme();
  const lang = useLang();

  return (
    <main className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerGlow} />
        <div className={styles.topRow}>
          <button
            type="button"
            className={styles.themeToggle}
            onClick={toggleTheme}
            aria-label={t(lang, theme === "dark" ? "themeToggleToLight" : "themeToggleToDark")}
          >
            {theme === "dark" ? <SunIcon size={18} /> : <MoonIcon size={18} />}
          </button>
          <img src={issLogo} alt="ISS · 125 years" className={styles.logo} />
        </div>
        <img src={heartBanner} alt="ISS from the Heart" className={styles.banner} />
        <div className={styles.titleBlock}>
          <h1 className={styles.title}>{title}</h1>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
      </div>

      {floatingCard && (
        <div className={styles.floatingCardWrap}>
          <div className={styles.floatingCard}>{floatingCard}</div>
        </div>
      )}

      <div className={styles.body}>{children}</div>
    </main>
  );
}
