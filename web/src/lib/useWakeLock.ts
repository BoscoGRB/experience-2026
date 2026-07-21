import { useEffect } from "react";

// Keeps the screen awake for as long as the calling screen is mounted —
// games are the intended use (late-night sessions between agenda items).
// Not every browser supports the Wake Lock API, and even where it's
// supported the request can be refused (low battery, permissions policy,
// non-secure context); either way this silently no-ops rather than
// blocking gameplay. The OS also releases the lock whenever the tab is
// backgrounded, so it's re-requested on visibility change.
export function useWakeLock() {
  useEffect(() => {
    if (!("wakeLock" in navigator)) return;

    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;

    async function acquire() {
      try {
        sentinel = await navigator.wakeLock.request("screen");
      } catch {
        sentinel = null;
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === "visible" && !cancelled) acquire();
    }

    acquire();
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      void sentinel?.release().catch(() => {});
    };
  }, []);
}
