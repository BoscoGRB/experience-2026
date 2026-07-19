import { Link } from "react-router-dom";
import { useToday } from "../lib/TodayContext";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import Countdown from "../components/Countdown";

export default function Today() {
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
  const nextSession = data.sessions.find((s) => new Date(s.endTime).getTime() > now);

  return (
    <main>
      <h1>{data.day.title}</h1>

      {nextSession && (
        <section aria-label={t(lang, "upNext")}>
          <h2>
            {t(lang, "upNext")}: {nextSession.title}
          </h2>
          <p>
            {new Date(nextSession.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} ·{" "}
            {nextSession.location}
          </p>
          <Link to={`/session/${nextSession.id}`}>{t(lang, "viewSession")}</Link>
        </section>
      )}

      <section aria-label={t(lang, "todaysTimeline")}>
        <h2>{t(lang, "todaysTimeline")}</h2>
        <ul>
          {data.sessions.map((s) => (
            <li key={s.id}>
              <Link to={`/session/${s.id}`}>
                {new Date(s.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} — {s.title}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {data.tomorrowTeaser ? (
        <p>
          {t(lang, "tomorrowLabel")}: {data.tomorrowTeaser}
        </p>
      ) : (
        <p>{t(lang, "finalDayMessage")}</p>
      )}
    </main>
  );
}
