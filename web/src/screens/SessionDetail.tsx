import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../lib/AuthContext";
import { useToday } from "../lib/TodayContext";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";

export default function SessionDetail() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { user } = useAuth();
  const { loading, getSession, refresh } = useToday();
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

  if (loading && !session) return <main><p>{t(lang, "loadingSession")}</p></main>;

  if (!session) {
    return (
      <main>
        <p>{t(lang, "sessionUnavailable")}</p>
        <Link to="/today">{t(lang, "backToToday")}</Link>
      </main>
    );
  }

  return (
    <main>
      <Link to="/today">← {t(lang, "backToToday")}</Link>
      <h1>{session.title}</h1>
      <p>
        {new Date(session.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        {" – "}
        {new Date(session.endTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · {session.location} ·{" "}
        {session.host}
      </p>
      <p>{session.description}</p>

      {session.materials.length > 0 && (
        <section aria-label={t(lang, "materials")}>
          <h2>{t(lang, "materials")}</h2>
          <ul>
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
        <Link to={`/session/${session.id}/issy`}>{t(lang, "askIssy")}</Link>
      ) : (
        <button onClick={markAttended} disabled={marking}>
          {marking ? t(lang, "marking") : t(lang, "markAttended")}
        </button>
      )}
    </main>
  );
}
