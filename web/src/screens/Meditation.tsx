import { useState } from "react";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import { MEDITATION_CATEGORIES, thumbnailUrl, type MeditationVideo } from "../lib/meditationVideos";
import ScreenHeader from "../components/ScreenHeader";
import GameSubNav from "../components/GameSubNav";
import { ArrowLeftIcon } from "../icons";
import styles from "./Meditation.module.css";

export default function Meditation() {
  const lang = useLang();
  // Two-step selection: `pendingVideo` gates the ad warning, `playingVideo`
  // is only set once the member has explicitly confirmed it.
  const [pendingVideo, setPendingVideo] = useState<MeditationVideo | null>(null);
  const [playingVideo, setPlayingVideo] = useState<MeditationVideo | null>(null);

  return (
    <ScreenHeader title={t(lang, "gameNameMeditation")}>
      <div className={styles.wrap}>
        <GameSubNav />

        {playingVideo ? (
          <div className={styles.playerSection}>
            <button type="button" className={styles.backButton} onClick={() => setPlayingVideo(null)}>
              <ArrowLeftIcon size={16} />
              {t(lang, "meditationBackToList")}
            </button>
            <div className={styles.playerWrap}>
              <iframe
                className={styles.player}
                src={`https://www.youtube-nocookie.com/embed/${playingVideo.id}?rel=0&autoplay=1`}
                title={playingVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            <p className={styles.playerTitle}>{playingVideo.title}</p>
          </div>
        ) : (
          <>
            <p className={styles.intro}>{t(lang, "meditationIntro")}</p>
            {MEDITATION_CATEGORIES.map((category, i) => (
              <section key={category.key} className={styles.category}>
                {i > 0 && <div className={styles.divider} />}
                <h2 className={styles.categoryTitle}>{t(lang, category.labelKey)}</h2>
                <div className={styles.videoList}>
                  {category.videos.map((video) => (
                    <button
                      key={video.id}
                      type="button"
                      className={styles.videoCard}
                      onClick={() => setPendingVideo(video)}
                    >
                      <img src={thumbnailUrl(video.id)} alt="" className={styles.thumbnail} loading="lazy" />
                      <span className={styles.videoTitle}>{video.title}</span>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </>
        )}

        {pendingVideo && (
          <div className={styles.dialogOverlay}>
            <div
              className={styles.dialog}
              role="dialog"
              aria-modal="true"
              aria-label={t(lang, "meditationDialogTitle")}
            >
              <h2 className={styles.dialogTitle}>{t(lang, "meditationDialogTitle")}</h2>
              <p className={styles.dialogBody}>{t(lang, "meditationDialogBody")}</p>
              <div className={styles.warningBanner}>{t(lang, "meditationDialogWarning")}</div>
              <div className={styles.dialogActions}>
                <button type="button" className={styles.cancelButton} onClick={() => setPendingVideo(null)}>
                  {t(lang, "meditationDialogCancel")}
                </button>
                <button
                  type="button"
                  className={styles.continueButton}
                  onClick={() => {
                    setPlayingVideo(pendingVideo);
                    setPendingVideo(null);
                  }}
                >
                  {t(lang, "meditationDialogContinue")}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ScreenHeader>
  );
}
