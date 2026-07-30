import { Link } from "react-router-dom";
import { useToday } from "../lib/TodayContext";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import { splitActivityHost } from "../lib/sessionTitle";
import { localize } from "../lib/agenda";
import Countdown from "../components/Countdown";
import ScreenHeader from "../components/ScreenHeader";
import styles from "./DayPlanning.module.css";

export default function DayPlanning() {
  const { data, loading, error, refresh } = useToday();
  const lang = useLang();

  if (loading && !data) {
    return (
      <ScreenHeader title={t(lang, "loadingToday")} showLanguageSwitcher>
        <p>{t(lang, "loadingToday")}</p>
      </ScreenHeader>
    );
  }
  if (error) {
    const message = t(lang, error === "expired" ? "experienceEnded" : "couldntLoadToday");
    return (
      <ScreenHeader title={message} showLanguageSwitcher>
        <p role="alert">{message}</p>
      </ScreenHeader>
    );
  }
  if (!data) return null;

  if (data.phase === "countdown") {
    return (
      <ScreenHeader title={t(lang, "countdownTitle")} showLanguageSwitcher>
        <Countdown target={data.eventStart} onComplete={refresh} />
        {data.teaser && <p>{data.teaser}</p>}
      </ScreenHeader>
    );
  }

  return (
    <ScreenHeader title={t(lang, "navDayPlanning")} subtitle={localize(data.day.title, lang)} showLanguageSwitcher>
      <ul className={styles.timeline}>
        {data.sessions.map((s) => {
          const isCurrent = s.id === data.currentSessionId;
          const { activity, host } = splitActivityHost(localize(s.title, lang));
          return (
            <li key={s.id} className={isCurrent ? styles.current : undefined}>
              <Link to={`/session/${s.id}`} className={styles.row}>
                <div className={styles.time}>
                  {new Date(s.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  {isCurrent && <span className={styles.nowBadge}>{t(lang, "nowBadge")}</span>}
                </div>
                <div className={styles.content}>
                  <div className={styles.activity}>{activity}</div>
                  {host && (
                    <div className={styles.host}>
                      {t(lang, "hostLabel")}: {host}
                    </div>
                  )}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </ScreenHeader>
  );
}
