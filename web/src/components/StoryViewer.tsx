import { useEffect, useRef, useState } from "react";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import type { StorySlide } from "../lib/agenda";
import { ArrowLeftIcon, CloseIcon } from "../icons";
import styles from "./StoryViewer.module.css";

// Roughly a reading-speed estimate (~18 chars/sec) clamped to a sane range,
// so a one-line caption and a longer paragraph don't get the same 5s.
function durationFor(slide: StorySlide): number {
  if (slide.type === "image") return 5000;
  return Math.min(10000, Math.max(4000, slide.body.length * 55));
}

const SWIPE_DOWN_THRESHOLD = 80;

export default function StoryViewer({
  slides,
  title,
  onClose,
}: {
  slides: StorySlide[];
  title: string;
  onClose: () => void;
}) {
  const lang = useLang();
  const [index, setIndex] = useState(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  // Full-screen overlay: don't let the page behind it scroll.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  function goNext() {
    setIndex((i) => (i + 1 >= slides.length ? i : i + 1));
    if (index + 1 >= slides.length) onClose();
  }

  function goPrev() {
    setIndex((i) => Math.max(0, i - 1));
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") goNext();
      else if (e.key === "ArrowLeft") goPrev();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, slides.length]);

  function handleTouchStart(e: React.TouchEvent) {
    const touch = e.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
  }

  function handleTouchEnd(e: React.TouchEvent) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (dy > SWIPE_DOWN_THRESHOLD && dy > Math.abs(dx) * 1.5) onClose();
  }

  if (slides.length === 0) return null;
  const slide = slides[index];

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className={styles.topBar}>
        <div className={styles.progressRow}>
          {slides.map((s, i) => (
            <div key={i} className={styles.progressTrack}>
              {i < index && <div className={styles.progressFillDone} />}
              {i === index && (
                <div
                  key={index}
                  className={styles.progressFillActive}
                  style={{ animationDuration: `${durationFor(s)}ms` }}
                  onAnimationEnd={goNext}
                />
              )}
            </div>
          ))}
        </div>
        <button type="button" className={styles.closeButton} aria-label={t(lang, "storyClose")} onClick={onClose}>
          <CloseIcon size={22} />
        </button>
      </div>

      <div className={styles.slide}>
        {slide.type === "image" ? (
          <div className={styles.imageWrap}>
            {/* Photos here are rarely pre-cropped to the app's own
                near-9:19.5 full-screen ratio (most are landscape source
                material) -- object-fit:cover on those would blindly crop
                away most of the width and, worse, can slice straight
                through a caption. Showing the full photo via
                object-fit:contain over its own blurred/darkened copy
                (a common "letterbox" treatment) guarantees nothing in the
                photo -- people, text -- is ever lost to cropping,
                regardless of the source aspect ratio or device size. */}
            <div className={styles.slideImageBg} style={{ backgroundImage: `url(${slide.url})` }} aria-hidden="true" />
            <img src={slide.url} alt={slide.alt ?? ""} className={styles.slideImage} />
            {slide.caption && (
              <div className={styles.imageCaption}>
                <div className={styles.imageCaptionHeading}>{slide.caption.heading}</div>
                {slide.caption.body && <p className={styles.imageCaptionBody}>{slide.caption.body}</p>}
              </div>
            )}
          </div>
        ) : (
          <div className={styles.textSlide}>
            <p>{slide.body}</p>
          </div>
        )}
      </div>

      <div className={styles.hintLeft} aria-hidden="true">
        <ArrowLeftIcon size={20} />
      </div>
      <div className={styles.hintRight} aria-hidden="true">
        <ArrowLeftIcon size={20} />
      </div>

      <button
        type="button"
        className={styles.tapZoneLeft}
        aria-label={t(lang, "storyPreviousSlide")}
        onClick={goPrev}
      />
      <button
        type="button"
        className={styles.tapZoneRight}
        aria-label={t(lang, "storyNextSlide")}
        onClick={goNext}
      />
    </div>
  );
}
