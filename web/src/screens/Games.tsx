import { Link } from "react-router-dom";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import { GAMES, gameName } from "../lib/games";
import ScreenHeader from "../components/ScreenHeader";
import styles from "./Games.module.css";

export default function Games() {
  const lang = useLang();

  return (
    <ScreenHeader title={t(lang, "navGames")} showLanguageSwitcher>
      <div className={styles.grid}>
        {GAMES.map((g) => (
          <Link
            key={g.id}
            to={g.ready && g.route ? g.route : `/games/${g.id}`}
            className={`${styles.tile} ${g.ready ? styles.tileReady : ""}`}
          >
            <g.Icon size={30} />
            <div>
              <div className={styles.tileBadge}>{g.ready ? t(lang, "gamePlayNow") : t(lang, "gameComingSoon")}</div>
              <div className={styles.tileName}>{gameName(g, lang)}</div>
            </div>
          </Link>
        ))}
      </div>
    </ScreenHeader>
  );
}
