import { useEffect, useState } from "react";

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
export default function Countdown({ target, onComplete }: { target: string; onComplete?: () => void }) {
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

  return (
    <div role="timer" aria-live="off">
      {days}d {String(hours).padStart(2, "0")}h {String(minutes).padStart(2, "0")}m{" "}
      {String(seconds).padStart(2, "0")}s
    </div>
  );
}
