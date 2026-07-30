import { useEffect, useState } from "react";
import styles from "./Countdown.module.css";

function format(msRemaining: number) {
  const totalSeconds = Math.max(0, Math.floor(msRemaining / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
}

// Purely cosmetic ticking display — the server already decided we're
// pre-event (TodayContext's `phase: "countdown"`); this just renders the
// time remaining until `target`.
//
// "inline" (default) is the small single-line version used on Home/Day
// Planning's countdown state. "hero" is the large, centered digital-clock
// style used on Visit Pass, where the countdown is the whole point of the
// screen. Units stay as untranslated single-letter suffixes in both
// variants, consistent with how "inline" already worked.
export default function Countdown({
  target,
  onComplete,
  variant = "inline",
}: {
  target: string;
  onComplete?: () => void;
  variant?: "inline" | "hero";
}) {
  const targetMs = new Date(target).getTime();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (now >= targetMs) onComplete?.();
  }, [now, targetMs, onComplete]);

  const { days, hours, minutes, seconds } = format(targetMs - now);

  if (variant === "hero") {
    const pad = (n: number) => String(n).padStart(2, "0");
    return (
      <div className={styles.hero} role="timer" aria-live="off">
        <div className={styles.unit}>
          <span className={styles.number}>{days}</span>
          <span className={styles.unitLabel}>d</span>
        </div>
        <span className={styles.separator}>:</span>
        <div className={styles.unit}>
          <span className={styles.number}>{pad(hours)}</span>
          <span className={styles.unitLabel}>h</span>
        </div>
        <span className={styles.separator}>:</span>
        <div className={styles.unit}>
          <span className={styles.number}>{pad(minutes)}</span>
          <span className={styles.unitLabel}>m</span>
        </div>
        <span className={styles.separator}>:</span>
        <div className={styles.unit}>
          <span className={styles.number}>{pad(seconds)}</span>
          <span className={styles.unitLabel}>s</span>
        </div>
      </div>
    );
  }

  return (
    <div role="timer" aria-live="off">
      {days}d {String(hours).padStart(2, "0")}h {String(minutes).padStart(2, "0")}m{" "}
      {String(seconds).padStart(2, "0")}s
    </div>
  );
}
