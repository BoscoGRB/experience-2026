import { Link, useParams } from "react-router-dom";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import ScreenHeader from "../components/ScreenHeader";

export default function IssyPlaceholder() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const lang = useLang();

  return (
    <ScreenHeader title={t(lang, "askIssy")}>
      <p>{t(lang, "issyComingSoon")}</p>
      <Link to={`/session/${sessionId}`}>← {t(lang, "backToSession")}</Link>
    </ScreenHeader>
  );
}
