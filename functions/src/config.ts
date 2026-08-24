// Shared across every Cloud Function so region stays in one place — the
// brief requires EU data residency (europe-west4) for all backend logic.
export const REGION = "europe-west4";

export const TIMEZONE = "Europe/Amsterdam";

// Day 1's full agenda becomes visible exactly here. Before this, the
// landing page is still reachable and members can log in, but no
// agenda/session content is shown (countdown instead) — enforced by the
// agenda Cloud Function built in the screens milestone, not here.
//
// Overrides are allowed in exactly two cases: the local emulator, and a
// deployed Cloud Functions instance that has explicitly opted in via
// STAGING_OVERRIDE=true. FUNCTIONS_EMULATOR is set automatically by
// `firebase emulators:start`. STAGING_OVERRIDE is NOT an emulator flag —
// it's only ever set via functions/.env.egm-experience-staging (a
// project-ID-scoped env file Firebase Functions v2 loads automatically at
// deploy time only when deploying to that exact project). It is never
// present when deploying to the real production project, so
// EVENT_START_OVERRIDE / EVENT_END_OVERRIDE / DAY_NUMBER_OVERRIDE /
// NOW_OVERRIDE have zero effect there — production always uses the real
// dates below, no matter what.
const isEmulator = process.env.FUNCTIONS_EMULATOR === "true";
const isStagingOverride = process.env.STAGING_OVERRIDE === "true";
const overridesAllowed = isEmulator || isStagingOverride;

export const EVENT_START =
  overridesAllowed && process.env.EVENT_START_OVERRIDE
    ? new Date(process.env.EVENT_START_OVERRIDE)
    : new Date("2026-09-01T00:00:00+02:00");

// Hard cutoff: no new logins and no existing session stays usable past
// this instant. Stored on every member doc as `sessionExpiresAt` so both
// Cloud Functions and Firestore rules can enforce it without duplicating
// the literal date in firestore.rules.
//
// Deliberately 2 days past the real event end (Sept 3 18:00) — an
// access-window extension only, confirmed with the user. Day 3 itself
// isn't extended or duplicated: DAY_BOUNDARIES below still derives Day
// 3's *content* window from EVENT_START (Sept 1 + 2 days = Sept 3), but
// its boundary explicitly ends at EVENT_END rather than the following
// midnight (see that comment), so Day 3 simply stays "today" — full
// agenda, every story card across all 3 days — all the way through
// Sept 5 18:00 instead of rolling over/expiring at the end of Sept 3.
export const EVENT_END =
  overridesAllowed && process.env.EVENT_END_OVERRIDE
    ? new Date(process.env.EVENT_END_OVERRIDE)
    : new Date("2026-09-05T18:00:00+02:00");

// Same reasoning as EVENT_START_OVERRIDE: simulates a specific moment in
// time (e.g. "13:20 on Day 1") without needing the real wall clock to
// reach it — used for anything that needs to know "now" for a decision
// that should be testable (e.g. which session is in progress).
export function now(): number {
  return overridesAllowed && process.env.NOW_OVERRIDE ? new Date(process.env.NOW_OVERRIDE).getTime() : Date.now();
}

export type DayNumber = 1 | 2 | 3;

export interface DayBoundary {
  dayNumber: DayNumber;
  dayId: string;
  start: Date;
  end: Date;
}

// Day 2/3 boundaries are derived from EVENT_START (+1 day, +2 days) rather
// than separate hardcoded literals -- both resolve to the same real dates
// in production (Sept 1 + 1 day = Sept 2, unaffected by DST since the
// event window never crosses a Europe/Amsterdam DST transition), but this
// way an EVENT_START_OVERRIDE test run (e.g. a full 3-day staging test on
// shifted August dates) gets internally-consistent day boundaries for
// free instead of Day 1 accidentally spanning until the real September 2
// literal. Plain ms arithmetic, not a timezone library, for the same
// reason as everywhere else in this file -- the exact 3 calendar days are
// known in advance and never span a DST change.
function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 86_400_000);
}

// Day 3 ends at EVENT_END (18:00), not midnight.
export const DAY_BOUNDARIES: DayBoundary[] = [
  { dayNumber: 1, dayId: "day-1", start: EVENT_START, end: addDays(EVENT_START, 1) },
  { dayNumber: 2, dayId: "day-2", start: addDays(EVENT_START, 1), end: addDays(EVENT_START, 2) },
  { dayNumber: 3, dayId: "day-3", start: addDays(EVENT_START, 2), end: EVENT_END },
];

// Same reasoning as EVENT_START_OVERRIDE: forces which day resolves as
// "today" regardless of the real date, so day-2/day-3 can be previewed
// without waiting for the actual event window.
export function resolveDay(now: number): DayBoundary | undefined {
  if (overridesAllowed && process.env.DAY_NUMBER_OVERRIDE) {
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

export type StoryCategory = "start" | "mid" | "end";

const STORY_CATEGORY_HOURS: Record<StoryCategory, number> = { start: 5, mid: 11, end: 16 };

// Story cards unlock progressively within a single event day, independent
// of which session (if any) they're related to. Cumulative by construction
// rather than by special-casing: thresholds are strictly increasing, so
// "now is past the end threshold" already implies "now is past start/mid
// too" — the caller just checks each category against its own threshold.
// Derived from boundary.start (always local midnight, Europe/Amsterdam —
// true in production and in the emulator/staging override convention,
// which always sets EVENT_START_OVERRIDE to a midnight literal) rather
// than hardcoding 9 more literal per-day dates.
export function storyUnlockThresholds(boundary: DayBoundary): Record<StoryCategory, number> {
  const midnight = boundary.start.getTime();
  return {
    start: midnight + STORY_CATEGORY_HOURS.start * 3_600_000,
    mid: midnight + STORY_CATEGORY_HOURS.mid * 3_600_000,
    end: midnight + STORY_CATEGORY_HOURS.end * 3_600_000,
  };
}
