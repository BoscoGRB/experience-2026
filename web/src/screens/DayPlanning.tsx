import { Link } from "react-router-dom";
import { useToday } from "../lib/TodayContext";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import { activityType } from "../lib/activityType";
import { ACTIVITY_ICONS } from "../icons";
import Countdown from "../components/Countdown";
import ScreenHeader from "../components/ScreenHeader";
import styles from "./DayPlanning.module.css";

export default function DayPlanning() {
  const { data, loading, error, refresh } = useToday();
  const lang = useLang();

  if (loading && !data) {
    return (
      <ScreenHeader title={t(lang, "loadingToday")}>
        <p>{t(lang, "loadingToday")}</p>
      </ScreenHeader>
    );
  }
  if (error) {
    const message = t(lang, error === "expired" ? "experienceEnded" : "couldntLoadToday");
    return (
      <ScreenHeader title={message}>
        <p role="alert">{message}</p>
      </ScreenHeader>
    );
  }
  if (!data) return null;

  if (data.phase === "countdown") {
    return (
      <ScreenHeader title={t(lang, "countdownTitle")}>
        <Countdown target={data.eventStart} onComplete={refresh} />
        {data.teaser && <p>{data.teaser}</p>}
      </ScreenHeader>
    );
  }

  const now = Date.now();
  const nextSessionId = data.sessions.find((s) => new Date(s.endTime).getTime() > now)?.id;

  return (
    <ScreenHeader title={t(lang, "navDayPlanning")} subtitle={data.day.title}>
      <ul className={styles.timeline}>
        {data.sessions.map((s) => {
          const Icon = ACTIVITY_ICONS[activityType(s)];
          const isCurrent = s.id === nextSessionId;
          return (
            <li key={s.id} className={isCurrent ? styles.current : undefined}>
              <Link to={`/session/${s.id}`} className={styles.row}>
                <span className={styles.iconBadge}>
                  <Icon size={20} />
                </span>
                <div className={styles.time}>
                  {new Date(s.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  {isCurrent && <span className={styles.badge}>{t(lang, "upNext")}</span>}
                </div>
                <div className={styles.title}>{s.title}</div>
                <div className={styles.meta}>{s.location}</div>
              </Link>
            </li>
          );
        })}
      </ul>
    </ScreenHeader>
  );
}
