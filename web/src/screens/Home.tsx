import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import { useToday } from "../lib/TodayContext";
import { useAuth } from "../lib/AuthContext";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import { AnimatedIconFrame, PlayBadgeIcon, SparkleIcon } from "../icons";
import { localize, type StoryCard } from "../lib/agenda";
import Countdown from "../components/Countdown";
import ScreenHeader from "../components/ScreenHeader";
import StoryViewer from "../components/StoryViewer";
import styles from "./Home.module.css";

export default function Home() {
  const { data, loading, error, refresh } = useToday();
  const { user, member } = useAuth();
  const lang = useLang();
  const [openStory, setOpenStory] = useState<StoryCard | null>(null);
  // Which story cards this member has already opened -- the row order
  // stays exactly as authored (members can scroll back to a watched
  // story), but a watched card's ring turns grey and stops pulsing so
  // it's visually clear which one to open next. Reuses the same
  // members/{uid}/progress/{docId} subcollection SessionDetail.tsx
  // already writes session-attendance docs into (see that file's
  // markAttended); story card IDs (day-1-start-01 etc.) and session IDs
  // (day-1-item-01 etc.) never collide, so sharing the collection is
  // safe and avoids a firestore.rules change.
  const [watchedIds, setWatchedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!user) return;
    return onSnapshot(collection(db, "members", user.uid, "progress"), (snap) => {
      setWatchedIds(new Set(snap.docs.map((d) => d.id)));
    });
  }, [user]);

  function openCard(card: StoryCard) {
    setOpenStory(card);
    if (user && !watchedIds.has(card.id)) {
      setDoc(doc(db, "members", user.uid, "progress", card.id), { completedAt: serverTimestamp() });
    }
  }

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

  // Single flat row, not grouped by category — start/mid/end still gate
  // *when* a card becomes available server-side (functions/src/config.ts),
  // but that grouping isn't shown in the UI at all. Locked categories
  // contribute no cards (their `cards` array is always [] until unlocked,
  // enforced server-side), so this naturally only ever lists what's
  // actually available right now. Order is exactly as returned (start,
  // then mid, then end) and never changes based on watched-state — see
  // watchedIds above for how "already watched" is signaled instead.
  const availableStoryCards = data.storyCategories.flatMap((section) => section.cards);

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
        <div className={styles.expectRow}>
          {availableStoryCards.map((card) => {
            // If the first slide is a real photo, show it as the card's
            // preview instead of the generic sparkle icon — a stronger,
            // more concrete "there's a story here" signal, and it's the
            // actual content waiting behind the tap rather than a generic
            // symbol. Falls back to the icon for cards that don't have a
            // real photo first slide yet (still-placeholder text-only
            // content, or the placeholder SVG itself — a portrait graphic
            // meant for the full-screen story viewer, cropped into this
            // small landscape-ish thumbnail box it'd show an oddly cropped
            // sliver, not read as "photo coming soon").
            const firstSlide = card.slides[0];
            const thumbnailUrl =
              firstSlide?.type === "image" && !firstSlide.url.startsWith("/placeholders/")
                ? firstSlide.url
                : undefined;
            const title = localize(card.title, lang);
            const watched = watchedIds.has(card.id);
            // A card with a real photo IS the photo — full-bleed, no
            // title on the face, same as an Instagram/WhatsApp story
            // preview. The ring + badge (still rendered below) are the
            // only "tappable story" signal for these; the title moves to
            // the button's aria-label instead, since removing the visible
            // text would otherwise leave the button with no accessible
            // name. Cards without a real photo yet keep the icon+title
            // face.
            const cardContent = thumbnailUrl ? (
              // The pulse animation scales the image up slightly on a
              // loop — this inner clip wrapper keeps it from poking past
              // the card's rounded corners at the peak of the pulse,
              // without needing overflow:hidden on the button itself
              // (which would also clip the badge, since that's
              // deliberately positioned half outside the card).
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
                className={`${styles.expectCard} ${styles.expectCardStory} ${thumbnailUrl ? styles.expectCardPhoto : ""} ${watched ? styles.expectCardWatched : ""}`}
                onClick={() => openCard(card)}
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
