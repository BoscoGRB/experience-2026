import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/AuthContext";
import { useLang } from "../lib/useLang";
import { useTheme } from "../lib/ThemeContext";
import { useToday } from "../lib/TodayContext";
import { formatEventDateRange } from "../lib/formatEventDateRange";
import { t } from "../i18n";
import { SunIcon, MoonIcon } from "../icons";
import LanguageSwitcher from "../components/LanguageSwitcher";
import Countdown from "../components/Countdown";
import heartBanner from "../assets/iss-heart-banner.png";
import issLogo from "../assets/iss-125-logo.png";
import styles from "./VisitPass.module.css";

// Purely decorative — not a real scannable barcode, just visual texture to
// sell the ticket-stub look. Fixed pattern, nothing encoded.
function BarcodeGlyph() {
  const widths = [2, 1, 3, 1, 4, 1, 1, 2, 1, 3, 1, 1, 2, 4, 1, 2, 1, 1, 3, 2];
  const gap = 1.4;
  let x = 0;
  const bars = widths.map((w) => {
    const bar = { x, w };
    x += w + gap;
    return bar;
  });
  const totalWidth = x - gap;

  return (
    <svg viewBox={`0 0 ${totalWidth} 40`} className={styles.barcodeSvg} aria-hidden="true" preserveAspectRatio="none">
      {bars.map((b, i) => (
        <rect key={i} x={b.x} y={0} width={b.w} height={40} />
      ))}
    </svg>
  );
}

export default function VisitPass() {
  const { member, signOut } = useAuth();
  const navigate = useNavigate();
  const lang = useLang();
  const { theme, toggleTheme } = useTheme();
  const { data, loading, error, refresh } = useToday();

  if (loading && !data) {
    return (
      <main className={styles.page}>
        <p>{t(lang, "loadingToday")}</p>
      </main>
    );
  }
  if (error) {
    const message = t(lang, error === "expired" ? "experienceEnded" : "couldntLoadToday");
    return (
      <main className={styles.page}>
        <p role="alert">{message}</p>
      </main>
    );
  }
  if (!data) return null;

  const firstName = member?.name?.split(" ")[0] ?? "";
  const greeting = t(lang, "visitPassGreeting").replace("{firstName}", firstName);
  const dateRange = formatEventDateRange(data.eventDates, lang);

  return (
    <main className={styles.page}>
      <div className={styles.topBar}>
        <div className={styles.brand}>
          <span className={styles.brandDot} aria-hidden="true" />
          ISS · EGM NETHERLANDS
        </div>
        <div className={styles.topBarRight}>
          <button
            type="button"
            className={styles.themeToggle}
            onClick={toggleTheme}
            aria-label={t(lang, theme === "dark" ? "themeToggleToLight" : "themeToggleToDark")}
          >
            {theme === "dark" ? <SunIcon size={16} /> : <MoonIcon size={16} />}
          </button>
          <LanguageSwitcher showAllLanguages />
        </div>
      </div>

      <div className={styles.headerBlock}>
        <div className={styles.headerGlow} aria-hidden="true" />
        <img src={issLogo} alt="ISS · 125 years" className={styles.logo} />
        <img src={heartBanner} alt="ISS from the Heart" className={styles.banner} />
      </div>

      <p className={styles.eyebrow}>{t(lang, "visitPassEyebrow")}</p>

      <div className={styles.card}>
        <div className={styles.cardTop}>
          <h1 className={styles.name}>{member?.name}</h1>
          <p className={styles.greeting}>{greeting}</p>
        </div>

        <div className={styles.perforation} aria-hidden="true">
          <span className={styles.notchLeft} />
          <span className={styles.dashedLine} />
          <span className={styles.notchRight} />
        </div>

        <div className={styles.cardBottom}>
          {data.phase === "countdown" ? (
            <div className={styles.countdownHero}>
              <div className={styles.countdownHeroLabel}>{t(lang, "countdownStartsIn")}</div>
              <Countdown target={data.eventStart} onComplete={refresh} variant="hero" />
              <div className={styles.countdownHeroDates}>{dateRange}</div>
            </div>
          ) : (
            <>
              <div className={styles.dateRow}>
                <div className={styles.dateInfo}>
                  <div className={styles.dateLabel}>{t(lang, "visitPassDateLabel")}</div>
                  <div className={styles.dateValue}>{dateRange}</div>
                </div>
                <span className={styles.stubDivider} aria-hidden="true" />
                <div className={styles.barcode}>
                  <BarcodeGlyph />
                </div>
              </div>

              <button className={styles.enterButton} onClick={() => navigate("/home")}>
                {t(lang, "visitPassEnter")}
              </button>
            </>
          )}
        </div>
      </div>

      <button className={styles.signOutButton} onClick={() => signOut()}>
        {t(lang, "signOut")}
      </button>
    </main>
  );
}
