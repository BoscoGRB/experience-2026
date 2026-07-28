import { useToday } from "../lib/TodayContext";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import IssyLogisticsChat from "../components/IssyLogisticsChat";
import Countdown from "../components/Countdown";
import ScreenHeader from "../components/ScreenHeader";

export default function AskIssy() {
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
      </ScreenHeader>
    );
  }

  return (
    <ScreenHeader title={t(lang, "issyLogisticsHeading")} showLanguageSwitcher>
      <IssyLogisticsChat sessions={data.sessions} tomorrowTeaser={data.tomorrowTeaser} greeting />
    </ScreenHeader>
  );
}
