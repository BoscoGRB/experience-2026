import { useToday } from "../lib/TodayContext";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import IssyLogisticsChat from "../components/IssyLogisticsChat";
import Countdown from "../components/Countdown";

export default function AskIssy() {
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
      </main>
    );
  }

  return (
    <main>
      <IssyLogisticsChat sessions={data.sessions} tomorrowTeaser={data.tomorrowTeaser} greeting />
    </main>
  );
}
