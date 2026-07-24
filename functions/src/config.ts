// Shared across every Cloud Function so region stays in one place — the
// brief requires EU data residency (europe-west4) for all backend logic.
export const REGION = "europe-west4";

export const TIMEZONE = "Europe/Amsterdam";

// Day 1's full agenda becomes visible exactly here. Before this, the
// landing page is still reachable and members can log in, but no
// agenda/session content is shown (countdown instead) — enforced by the
// agenda Cloud Function built in the screens milestone, not here.
//
// Emulator-only override: the real dates are in the future, which would
// otherwise make it impossible to exercise the "live" agenda locally.
// FUNCTIONS_EMULATOR is set automatically by `firebase emulators:start`
// and is never present in production, so EVENT_START_OVERRIDE /
// EVENT_END_OVERRIDE (ISO strings) have zero effect on deployed functions.
const isEmulator = process.env.FUNCTIONS_EMULATOR === "true";

export const EVENT_START =
  isEmulator && process.env.EVENT_START_OVERRIDE
    ? new Date(process.env.EVENT_START_OVERRIDE)
    : new Date("2026-09-01T00:00:00+02:00");

// Hard cutoff: no new logins and no existing session stays usable past
// this instant. Stored on every member doc as `sessionExpiresAt` so both
// Cloud Functions and Firestore rules can enforce it without duplicating
// the literal date in firestore.rules.
export const EVENT_END =
  isEmulator && process.env.EVENT_END_OVERRIDE
    ? new Date(process.env.EVENT_END_OVERRIDE)
    : new Date("2026-09-03T18:00:00+02:00");

// Emulator-only, same reasoning as EVENT_START_OVERRIDE: simulates a
// specific moment in time (e.g. "13:20 on Day 1") without needing the real
// wall clock to reach it — used for anything that needs to know "now" for
// a decision that should be testable (e.g. which session is in progress).
export function now(): number {
  return isEmulator && process.env.NOW_OVERRIDE ? new Date(process.env.NOW_OVERRIDE).getTime() : Date.now();
}

export type DayNumber = 1 | 2 | 3;

interface DayBoundary {
  dayNumber: DayNumber;
  dayId: string;
  start: Date;
  end: Date;
}

// Explicit per-day windows rather than generic timezone math — the exact
// 3 calendar days are known in advance, so this is simpler and more
// auditable than reimplementing Europe/Amsterdam day-boundary conversion.
// Day 3 ends at EVENT_END (18:00), not midnight.
export const DAY_BOUNDARIES: DayBoundary[] = [
  { dayNumber: 1, dayId: "day-1", start: EVENT_START, end: new Date("2026-09-02T00:00:00+02:00") },
  { dayNumber: 2, dayId: "day-2", start: new Date("2026-09-02T00:00:00+02:00"), end: new Date("2026-09-03T00:00:00+02:00") },
  { dayNumber: 3, dayId: "day-3", start: new Date("2026-09-03T00:00:00+02:00"), end: EVENT_END },
];

// Emulator-only, same reasoning as EVENT_START_OVERRIDE: forces which day
// resolves as "today" regardless of the real date, so day-2/day-3 can be
// previewed locally without waiting for the actual event window.
export function resolveDay(now: number): DayBoundary | undefined {
  if (isEmulator && process.env.DAY_NUMBER_OVERRIDE) {
    const forced = Number(process.env.DAY_NUMBER_OVERRIDE);
    return DAY_BOUNDARIES.find((d) => d.dayNumber === forced);
  }
  return DAY_BOUNDARIES.find((d) => now >= d.start.getTime() && now < d.end.getTime());
}

// Important invariant: crossing a DAY_BOUNDARIES edge (e.g. midnight into
// day 2) must never affect session validity. Only EVENT_END does that —
// see sessionExpiresAt / sessionActive() in firestore.rules, which is
// deliberately keyed off EVENT_END alone, not resolveDay(). Games and other
// non-agenda screens should never call getToday or otherwise depend on
// resolveDay, so a day rollover can't interrupt something already in
// progress there.
