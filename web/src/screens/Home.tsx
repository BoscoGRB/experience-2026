import { useEffect, useRef, useState } from "react";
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

// A real (non-placeholder) first slide doubles as the card's own cover
// thumbnail on the row -- it's the "banner", not the first page of the
// story. Shared by the card face (which slide to show as the preview) and
// the viewer (which slide to open on / exclude entirely), so both agree on
// what counts as a cover. Cards without a real photo first slide have
// nothing acting as a cover, so nothing is excluded for them.
function coverSlideUrl(card: StoryCard): string | undefined {
  const first = card.slides[0];
  return first?.type === "image" && !first.url.startsWith("/placeholders/") ? first.url : undefined;
}

// The cover slide is never itself part of the browsable story -- opening
// the viewer starts right past it, and since it's excluded from the array
// entirely (not just an initial index), swiping backward can't reach it
// either. Falls back to the full slide list if a card ever has *only* a
// cover slide and nothing else, so a tap still opens something instead of
// silently doing nothing (StoryViewer renders null for an empty array).
function viewerSlidesFor(card: StoryCard): StoryCard["slides"] {
  if (!coverSlideUrl(card)) return card.slides;
  const rest = card.slides.slice(1);
  return rest.length > 0 ? rest : card.slides;
}

// A card authored with only a cover slide and nothing else is a pure
// banner (e.g. a section divider between two real stories) — there's no
// story behind it, so it shouldn't invite a tap. viewerSlidesFor's
// single-slide fallback exists for the *unintentional* case of a story
// that only ever got a cover; this is the deliberate one.
function isBannerOnly(card: StoryCard): boolean {
  return card.slides.length === 1 && !!coverSlideUrl(card);
}

export default function Home() {
  const { data, loading, error, refresh } = useToday();
  const { user, member } = useAuth();
  const lang = useLang();
  const [openStory, setOpenStory] = useState<StoryCard | null>(null);
  const storyRowRef = useRef<HTMLDivElement>(null);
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

  // Computed here, unconditionally, rather than inside the "live"-phase
  // render branch below -- a hook (the scroll effect right after this)
  // can't be called only on some renders (e.g. skipped on the countdown-
  // phase return), so both it and the values it depends on have to sit
  // above every early return. `data?.phase === "live"` guards the case
  // where there's nothing to compute yet (loading, countdown, no data).
  const storyCardsWithDay =
    data?.phase === "live"
      ? data.storyCategories.flatMap((section) => section.cards.map((card) => ({ card, dayNumber: section.dayNumber })))
      : [];
  // Where today's own cards start in the row -- used to auto-scroll past
  // prior days' history on load, so a returning member lands on what's new
  // today instead of having to scroll through the whole multi-day stretch
  // first. -1 (nothing from today yet) or 0 (today's cards are already at
  // the very front, e.g. Day 1) both mean "nothing to scroll past".
  const todayStartIndex =
    data?.phase === "live" ? storyCardsWithDay.findIndex((c) => c.dayNumber === data.dayNumber) : -1;

  useEffect(() => {
    if (todayStartIndex <= 0) return;
    const target = storyRowRef.current?.children[todayStartIndex] as HTMLElement | undefined;
    target?.scrollIntoView({ inline: "start", block: "nearest" });
  }, [todayStartIndex]);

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

  // Single flat row, not grouped by day/category — start/mid/end still
  // gate *when* a card becomes available server-side
  // (functions/src/config.ts), but that grouping isn't shown in the UI at
  // all. The server now accumulates every day up to and including today
  // (not just today), so this row keeps growing across the whole event
  // instead of losing yesterday's cards at the day rollover. Locked
  // categories contribute no cards (their `cards` array is always [] until
  // unlocked, enforced server-side). Order is exactly as returned
  // (day ascending, then start/mid/end) and never changes based on
  // watched-state — see watchedIds above for how "already watched" is
  // signaled instead. (storyCardsWithDay/todayStartIndex are computed
  // above, before the early returns, since the scroll effect needs them.)
  const availableStoryCards = storyCardsWithDay.map((c) => c.card);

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
        <div className={styles.expectRow} ref={storyRowRef}>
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
            // sliver, not read as "photo coming soon"). Same slide the
            // viewer treats as a cover-only banner below, not real story
            // content — see coverSlideUrl.
            const thumbnailUrl = coverSlideUrl(card);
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
            // A pure-banner card (single cover slide, nothing behind it)
            // renders as a plain div — no button semantics, no onClick, no
            // "tap me" ring/badge, since there's no story to open.
            if (isBannerOnly(card)) {
              return (
                <div key={card.id} className={`${styles.expectCard} ${styles.expectCardPhoto} ${styles.expectCardBannerOnly}`}>
                  {cardContent}
                </div>
              );
            }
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
          slides={viewerSlidesFor(openStory)}
          title={localize(openStory.title, lang)}
          onClose={() => setOpenStory(null)}
        />
      )}
    </>
  );
}
