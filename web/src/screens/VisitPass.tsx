import { useEffect, useRef } from "react";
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
import countdownBgVideo from "../assets/countdown-bg-orange.mp4";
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
  const videoRef = useRef<HTMLVideoElement>(null);

  const isCountdown = data?.phase === "countdown";

  // Belt-and-braces for iOS Safari/PWA, which is known to sometimes
  // ignore the autoPlay attribute on a <video> that mounts after the
  // initial page load (as this one does -- it only enters the DOM once
  // `data` resolves to phase "countdown"). playsInline renders as a real
  // HTML attribute fine, but React's `muted` JSX prop only ever sets the
  // DOM *property*, never the literal HTML *attribute* (a long-standing
  // React quirk) -- confirmed via a real render: `video.muted` was true
  // but `hasAttribute('muted')` was false. iOS Safari's autoplay gate is
  // known to check for the attribute specifically, so set it explicitly
  // here rather than trust the JSX prop alone. Swallow the .play()
  // rejection -- if autoplay is genuinely blocked there's nothing else to
  // do, and the poster-less <video> just shows its first frame instead.
  useEffect(() => {
    if (!isCountdown) return;
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.setAttribute("muted", "");
    video.play().catch(() => {});
  }, [isCountdown]);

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
  // Deliberately always English during countdown, regardless of `lang` --
  // the per-language "Are you ready?" translations read awkwardly
  // machine-translated (e.g. Dutch "Ben je klaar" vs. the more natural
  // "Ben je er klaar voor"), so this one line stays English for everyone
  // rather than risk the same issue in the other 4 languages. Once live,
  // the rest of the greeting still uses the member's real language.
  const greeting = t(isCountdown ? "en" : lang, isCountdown ? "visitPassGreetingCountdown" : "visitPassGreeting").replace(
    "{firstName}",
    firstName
  );
  const dateRange = formatEventDateRange(data.eventDates, lang);

  return (
    <main className={styles.page}>
      {isCountdown && (
        <>
          {/* muted + playsInline as real HTML attributes (not just JS
              properties) is the actual iOS autoplay requirement; the
              useEffect above is a belt-and-braces retry on top of this. */}
          <video
            ref={videoRef}
            className={styles.bgVideo}
            src={countdownBgVideo}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-hidden="true"
          />
          <div className={styles.bgVideoOverlay} aria-hidden="true" />
        </>
      )}
      <div className={styles.content}>
        <div className={styles.topBar}>
          <div className={`${styles.brand} ${isCountdown ? styles.brandOnVideo : ""}`}>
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

        <p className={`${styles.eyebrow} ${isCountdown ? styles.eyebrowOnVideo : ""}`}>
          {t(lang, "visitPassEyebrow")}
        </p>

        <div className={`${styles.card} ${isCountdown ? styles.cardOnVideo : ""}`}>
          <div className={styles.cardTop}>
            <h1 className={styles.name}>{member?.name}</h1>
            <p className={styles.greeting}>{greeting}</p>
          </div>

          <div className={styles.perforation} aria-hidden="true">
            <span className={`${styles.notchLeft} ${isCountdown ? styles.notchOnVideo : ""}`} />
            <span className={`${styles.dashedLine} ${isCountdown ? styles.dashedLineOnVideo : ""}`} />
            <span className={`${styles.notchRight} ${isCountdown ? styles.notchOnVideo : ""}`} />
          </div>

          <div className={`${styles.cardBottom} ${isCountdown ? styles.cardBottomOnVideo : ""}`}>
            {isCountdown ? (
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
      </div>
    </main>
  );
}
