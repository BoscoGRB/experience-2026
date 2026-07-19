import { Link, useParams } from "react-router-dom";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";

export default function IssyPlaceholder() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const lang = useLang();

  return (
    <main>
      <p>{t(lang, "issyComingSoon")}</p>
      <Link to={`/session/${sessionId}`}>← {t(lang, "backToSession")}</Link>
    </main>
  );
}
