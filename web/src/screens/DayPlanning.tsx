import { Link } from "react-router-dom";
import { useToday } from "../lib/TodayContext";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import { activityType } from "../lib/activityType";
import { ACTIVITY_ICONS } from "../icons";
import Countdown from "../components/Countdown";
import styles from "./DayPlanning.module.css";

export default function DayPlanning() {
  const { data, loading, error, refresh } = useToday();
  const lang = useLang();

  if (loading && !data) return <main><p>{t(lang, "loadingToday")}</p></main>;
  if (error) return <main><p role="alert">{t(lang, error === "expired" ? "experienceEnded" : "couldntLoadToday")}</p></main>;
  if (!data) return null;

  if (data.phase === "countdown") {
    return (
      <main>
        <h1>{t(lang, "countdownTitle")}</h1>
        <Countdown target={data.eventStart} onComplete={refresh} />
        {data.teaser && <p>{data.teaser}</p>}
      </main>
    );
  }

  const now = Date.now();
  const nextSessionId = data.sessions.find((s) => new Date(s.endTime).getTime() > now)?.id;

  return (
    <main>
      <h1>{t(lang, "navDayPlanning")}</h1>
      <p className={styles.dayTitle}>{data.day.title}</p>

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
    </main>
  );
}
