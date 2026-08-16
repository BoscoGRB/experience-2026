import { useState } from "react";
import { Link } from "react-router-dom";
import { useToday } from "../lib/TodayContext";
import { useAuth } from "../lib/AuthContext";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import { AnimatedIconFrame, PlayBadgeIcon, SparkleIcon } from "../icons";
import { localize, type StoryCard, type StoryCategory } from "../lib/agenda";
import Countdown from "../components/Countdown";
import ScreenHeader from "../components/ScreenHeader";
import StoryViewer from "../components/StoryViewer";
import styles from "./Home.module.css";

const CATEGORY_LABEL_KEY: Record<StoryCategory, string> = {
  start: "storyCategoryStart",
  mid: "storyCategoryMid",
  end: "storyCategoryEnd",
};

export default function Home() {
  const { data, loading, error, refresh } = useToday();
  const { member } = useAuth();
  const lang = useLang();
  const [openStory, setOpenStory] = useState<StoryCard | null>(null);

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

  const firstName = member?.name?.split(" ")[0] ?? "";

  if (data.phase === "countdown") {
    return (
      <ScreenHeader title={t(lang, "countdownTitle")} showLanguageSwitcher>
        <Countdown target={data.eventStart} onComplete={refresh} />
        {data.teaser && <p>{data.teaser}</p>}
      </ScreenHeader>
    );
  }

  // Sessions are time+title only now (no end time), so the full day's
  // timeline stays stable rather than shrinking as items pass — "next" is
  // just the first one that hasn't started yet.
  const now = Date.now();
  const nextSession = data.sessions.find((s) => new Date(s.startTime).getTime() > now);

  return (
    <>
      <ScreenHeader
        showLanguageSwitcher
        title={`${t(lang, "welcomeHeading")}, ${firstName}!`}
        subtitle={localize(data.day.title, lang)}
        floatingCard={
          nextSession && (
            <Link to={`/session/${nextSession.id}`} className={styles.upNext}>
              <div className={styles.upNextLabel}>{t(lang, "upNext")}</div>
              <div className={styles.upNextTitle}>{localize(nextSession.title, lang)}</div>
              <div className={styles.upNextMeta}>
                {new Date(nextSession.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                {nextSession.location ? ` · ${nextSession.location}` : ""}
              </div>
            </Link>
          )
        }
      >
        <h2 className={styles.sectionTitle}>{t(lang, "whatToExpect")}</h2>
        {data.storyCategories.map((section) => {
          // Locked: a quiet, non-interactive "unlocks at HH:MM" placeholder
          // — same teaser intent as the tomorrow-heads-up section below,
          // gives members a reason to check back. Unlocked-but-empty (no
          // cards authored yet for this day/category): hidden entirely,
          // since there's no future time left to show and an empty header
          // would read as broken rather than "coming soon".
          if (!section.unlocked) {
            return (
              <div key={section.category} className={styles.expectSection}>
                <h3 className={styles.expectCategoryTitle}>{t(lang, CATEGORY_LABEL_KEY[section.category])}</h3>
                <p className={styles.expectLocked}>
                  {t(lang, "storyCategoryLocked").replace(
                    "{time}",
                    new Date(section.unlocksAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                  )}
                </p>
              </div>
            );
          }
          if (section.cards.length === 0) return null;

          return (
            <div key={section.category} className={styles.expectSection}>
              <h3 className={styles.expectCategoryTitle}>{t(lang, CATEGORY_LABEL_KEY[section.category])}</h3>
              <div className={styles.expectRow}>
                {section.cards.map((card) => {
                  // If the first slide is a real photo, show it as the
                  // card's preview instead of the generic sparkle icon — a
                  // stronger, more concrete "there's a story here" signal,
                  // and it's the actual content waiting behind the tap
                  // rather than a generic symbol. Falls back to the icon
                  // for cards that don't have a real photo first slide yet
                  // (still-placeholder text-only content, or the
                  // placeholder SVG itself — a portrait graphic meant for
                  // the full-screen story viewer, cropped into this small
                  // landscape-ish thumbnail box it'd show an oddly cropped
                  // sliver, not read as "photo coming soon").
                  const firstSlide = card.slides[0];
                  const thumbnailUrl =
                    firstSlide?.type === "image" && !firstSlide.url.startsWith("/placeholders/")
                      ? firstSlide.url
                      : undefined;
                  const title = localize(card.title, lang);
                  // A card with a real photo IS the photo — full-bleed, no
                  // title on the face, same as an Instagram/WhatsApp story
                  // preview. The ring + badge (still rendered below) are
                  // the only "tappable story" signal for these; the title
                  // moves to the button's aria-label instead, since
                  // removing the visible text would otherwise leave the
                  // button with no accessible name. Cards without a real
                  // photo yet keep the icon+title face.
                  const cardContent = thumbnailUrl ? (
                    // The pulse animation scales the image up slightly on
                    // a loop — this inner clip wrapper keeps it from
                    // poking past the card's rounded corners at the peak
                    // of the pulse, without needing overflow:hidden on the
                    // button itself (which would also clip the badge,
                    // since that's deliberately positioned half outside
                    // the card).
                    <span className={styles.expectThumbClip}>
                      <img src={thumbnailUrl} alt="" className={styles.expectThumbFull} />
                    </span>
                  ) : (
                    <>
                      <div className={styles.expectIcon}>
                        <AnimatedIconFrame motion="float">
                          <SparkleIcon size={30} />
                        </AnimatedIconFrame>
                      </div>
                      <div className={styles.expectTitle}>{title}</div>
                    </>
                  );
                  return (
                    <button
                      key={card.id}
                      type="button"
                      className={`${styles.expectCard} ${styles.expectCardStory} ${thumbnailUrl ? styles.expectCardPhoto : ""}`}
                      onClick={() => setOpenStory(card)}
                      aria-label={thumbnailUrl ? title : undefined}
                    >
                      <span className={styles.expectStoryBadge} aria-hidden="true">
                        <PlayBadgeIcon size={11} />
                      </span>
                      {cardContent}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        <div className={styles.tomorrowSection}>
          {data.nextDayPreview ? (
            <>
              {data.tomorrowTeaser && (
                <p className={styles.tomorrow}>
                  {t(lang, "tomorrowLabel")}: {data.tomorrowTeaser}
                </p>
              )}
              <p className={styles.nextDayHeadsUp}>
                {t(lang, "nextDayHeadsUp")
                  .replace(
                    "{time}",
                    new Date(data.nextDayPreview.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                  )
                  .replace("{title}", localize(data.nextDayPreview.title, lang))}
              </p>
            </>
          ) : (
            <p className={styles.tomorrow}>{t(lang, "finalDayMessage")}</p>
          )}
        </div>
      </ScreenHeader>

      {openStory && (
        <StoryViewer
          slides={openStory.slides}
          title={localize(openStory.title, lang)}
          onClose={() => setOpenStory(null)}
        />
      )}
    </>
  );
}
