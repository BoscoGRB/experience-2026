import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../lib/AuthContext";
import { useToday } from "../lib/TodayContext";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import { localize } from "../lib/agenda";
import IssyLogisticsChat from "../components/IssyLogisticsChat";
import ScreenHeader from "../components/ScreenHeader";
import styles from "./SessionDetail.module.css";

export default function SessionDetail() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { user } = useAuth();
  const { data, loading, getSession, refresh } = useToday();
  const lang = useLang();
  const [completed, setCompleted] = useState(false);
  const [marking, setMarking] = useState(false);

  const session = sessionId ? getSession(sessionId) : undefined;

  useEffect(() => {
    // Deep-link or hard refresh: TodayContext may not have fetched yet.
    if (!session && !loading) refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!user || !sessionId) return;
    return onSnapshot(doc(db, "members", user.uid, "progress", sessionId), (snap) => {
      setCompleted(snap.exists());
    });
  }, [user, sessionId]);

  async function markAttended() {
    if (!user || !sessionId) return;
    setMarking(true);
    try {
      await setDoc(doc(db, "members", user.uid, "progress", sessionId), {
        completedAt: serverTimestamp(),
      });
    } finally {
      setMarking(false);
    }
  }

  if (loading && !session) {
    return (
      <ScreenHeader title={t(lang, "loadingSession")}>
        <p>{t(lang, "loadingSession")}</p>
      </ScreenHeader>
    );
  }

  if (!session) {
    return (
      <ScreenHeader title={t(lang, "sessionUnavailable")}>
        <p>{t(lang, "sessionUnavailable")}</p>
        <Link to="/home">{t(lang, "backToToday")}</Link>
      </ScreenHeader>
    );
  }

  const formatTime = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const timeRange = session.endTime
    ? `${formatTime(session.startTime)} – ${formatTime(session.endTime)}`
    : formatTime(session.startTime);
  const meta = [timeRange, session.location, session.host].filter(Boolean).join(" · ");

  return (
    <ScreenHeader title={localize(session.title, lang)} subtitle={meta}>
      <Link to="/home" className={styles.back}>
        ← {t(lang, "backToToday")}
      </Link>
      {session.description && <p>{session.description}</p>}

      {session.personalSchedule && session.personalSchedule.length > 0 && (
        <section aria-label={t(lang, "personalScheduleHeading")}>
          <h2>{t(lang, "personalScheduleHeading")}</h2>
          <ol className={styles.personalSchedule}>
            {session.personalSchedule.map((stop, i) => (
              <li key={i}>
                <span className={styles.personalScheduleTime}>
                  {formatTime(stop.startTime)} – {formatTime(stop.endTime)}
                </span>
                <span className={styles.personalScheduleStop}>{stop.stop}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {session.materials.length > 0 && (
        <section aria-label={t(lang, "materials")}>
          <h2>{t(lang, "materials")}</h2>
          <ul className={styles.materials}>
            {session.materials.map((m, i) => (
              <li key={i}>
                {m.type === "link" ? (
                  <a href={m.url} target="_blank" rel="noreferrer">
                    {m.label}
                  </a>
                ) : (
                  <>
                    <strong>{m.label}:</strong> {m.body}
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {completed ? (
        <Link to={`/session/${session.id}/issy`} className={styles.askIssyLink}>
          {t(lang, "askIssy")}
        </Link>
      ) : (
        <button className={styles.primaryButton} onClick={markAttended} disabled={marking}>
          {marking ? t(lang, "marking") : t(lang, "markAttended")}
        </button>
      )}

      {data?.phase === "live" && (
        <IssyLogisticsChat sessions={data.sessions} tomorrowTeaser={data.tomorrowTeaser} />
      )}
    </ScreenHeader>
  );
}
