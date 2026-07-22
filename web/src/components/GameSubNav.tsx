import { useState } from "react";
import { Link } from "react-router-dom";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import { HouseIcon, ArrowLeftIcon } from "../icons";
import styles from "./GameSubNav.module.css";

// Compact icon+tiny-caption nav shared by all 4 games — replaces a text
// "← Back to Games" link and an always-visible instructions paragraph, so
// the actual game gets the vertical space instead. Longer instructions go
// behind a "?" toggle rather than being shown by default.
export default function GameSubNav({ helpText }: { helpText?: string }) {
  const lang = useLang();
  const [showHelp, setShowHelp] = useState(false);

  return (
    <div className={styles.wrap}>
      <div className={styles.row}>
        <Link to="/home" className={styles.navButton}>
          <HouseIcon size={18} />
          <span className={styles.navLabel}>{t(lang, "gameNavHome")}</span>
        </Link>
        <Link to="/games" className={styles.navButton}>
          <ArrowLeftIcon size={18} />
          <span className={styles.navLabel}>{t(lang, "gameNavBack")}</span>
        </Link>
        {helpText && (
          <button
            type="button"
            className={styles.helpButton}
            onClick={() => setShowHelp((v) => !v)}
            aria-label={t(lang, "gameNavHelp")}
            aria-expanded={showHelp}
          >
            ?
          </button>
        )}
      </div>
      {helpText && showHelp && <p className={styles.helpText}>{helpText}</p>}
    </div>
  );
}
