/**
 * Seeds days + sessions from agenda-draft.json — a DRAFT/CONCEPT schedule,
 * not final. To update the agenda, edit agenda-draft.json directly (no
 * code changes needed) and re-run this script.
 *
 * Usage (from functions/): npm run seed:agenda
 * Targets sept-1e2g3m by default -- override with FIREBASE_PROJECT_ID (see
 * seedMembers.ts's header comment for the same env var on that script).
 */
import { applicationDefault, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore, Timestamp } from "firebase-admin/firestore";
import agendaDraft from "./agenda-draft.json";

initializeApp({
  credential: applicationDefault(),
  projectId: process.env.FIREBASE_PROJECT_ID || "sept-1e2g3m",
});

// Authored once per language, same as the rest of the app's copy — kept
// in English only where the source is a proper noun/person/team code
// (see agenda-draft.json's per-entry comments where that applies).
type LocalizedText = Record<"en" | "nl" | "da" | "no", string>;

type DayEntry = {
  dayId: string;
  dayNumber: 1 | 2 | 3;
  date: string;
  title: LocalizedText;
  teaser: string;
};

type StorySlide = { type: "image"; url: string; alt?: string } | { type: "text"; body: string };

// One member's stop, in HH:MM Europe/Amsterdam, same format as a session's
// own top-level `time` field.
type PersonalizedStopEntry = { start: string; end: string; stop: string };

type SessionEntry = {
  dayId: string;
  time: string; // HH:MM, Europe/Amsterdam
  title: LocalizedText;
  // Personalized sub-schedule, keyed by memberId — only the Day 1 "Walk the
  // Floor" item has this today. Each member walks the same stops, in their
  // own order.
  personalizedStops?: Record<string, PersonalizedStopEntry[]>;
  // memberIds who don't get this session at all -- a reduced schedule for
  // some attendees. See functions/src/agenda.ts's SessionDoc comment for
  // the full reasoning (deny-list, default = everyone sees it).
  excludeMembers?: string[];
};

// Instagram-Story-style "What to expect" cards -- independent of sessions,
// grouped into 3 time-gated categories per day (see
// functions/src/config.ts's storyUnlockThresholds). Order within a
// (dayId, category) pair is array order in agenda-draft.json.
type StoryCardEntry = {
  dayId: string;
  category: "start" | "mid" | "end";
  title: LocalizedText;
  slides: StorySlide[];
};

// Every session/story-card time is computed from each day's own `date`
// field below, at seed time -- unlike EVENT_START/EVENT_END (read live,
// per-request, by functions/src/config.ts), these become fixed Firestore
// Timestamps the moment this script runs. So a staging test on shifted
// dates (e.g. a full 3-day run starting sooner than the real Sept 1)
// needs the *seeded* dates shifted too, or every session would still sit
// on its real-September date while EVENT_START/END say something else
// entirely -- "next session" and Day Planning would never line up with
// the actual test window. Opt-in only: reuses EVENT_START_OVERRIDE's own
// value (same env var already used for the deployed Cloud Functions, one
// source of truth) so Day 1's date shifts and every other day shifts the
// same number of days relative to it -- agenda-draft.json's own dates are
// left completely untouched for every normal seed run (dev or staging).
function applyDateOverride(entries: DayEntry[]): DayEntry[] {
  const override = process.env.EVENT_START_OVERRIDE;
  if (!override) return entries;
  const day1Date = override.slice(0, 10); // "YYYY-MM-DD"
  const [year, month, date] = day1Date.split("-").map(Number);
  console.log(`⚠ EVENT_START_OVERRIDE set -- seeding shifted dates starting ${day1Date}, not agenda-draft.json's authored September dates.`);
  // Date.UTC() used purely as a calendar calculator (adding N days, with
  // correct month/year rollover) -- never converted through a real
  // timezone. Using .toISOString() here instead would silently shift the
  // date back a day: CEST is UTC+2, so midnight CEST rendered as an ISO
  // *UTC* string reads as 22:00 the *previous* day (caught this via the
  // local emulator before it ever touched real staging data).
  return entries.map((day) => {
    const shifted = new Date(Date.UTC(year, month - 1, date + (day.dayNumber - 1)));
    const yyyy = shifted.getUTCFullYear();
    const mm = String(shifted.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(shifted.getUTCDate()).padStart(2, "0");
    return { ...day, date: `${yyyy}-${mm}-${dd}` };
  });
}

const days = applyDateOverride(agendaDraft.days as DayEntry[]);
const sessions = agendaDraft.sessions as SessionEntry[];
const storyCards = agendaDraft.storyCards as StoryCardEntry[];

function dayOf(session: SessionEntry): DayEntry {
  const day = days.find((d) => d.dayId === session.dayId);
  if (!day) throw new Error(`No day entry for dayId "${session.dayId}" (session "${session.title.en}")`);
  return day;
}

function timeOn(day: DayEntry, hhmm: string): Date {
  return new Date(`${day.date}T${hhmm}:00+02:00`);
}

function startTimeFor(session: SessionEntry): Date {
  return timeOn(dayOf(session), session.time);
}

function personalizedStopsFor(session: SessionEntry) {
  if (!session.personalizedStops) return {};
  const day = dayOf(session);
  const result: Record<string, { stop: string; startTime: Timestamp; endTime: Timestamp }[]> = {};
  for (const [memberId, stops] of Object.entries(session.personalizedStops)) {
    result[memberId] = stops.map((s) => ({
      stop: s.stop,
      startTime: Timestamp.fromDate(timeOn(day, s.start)),
      endTime: Timestamp.fromDate(timeOn(day, s.end)),
    }));
  }
  return result;
}

// Wipes the whole sessions collection first so re-seeding after an edit
// (renumbered items, deleted rows) produces exactly the current
// agenda-draft.json — not that plus leftover docs from a previous run
// under different doc IDs.
async function clearExistingSessions(db: FirebaseFirestore.Firestore) {
  const snap = await db.collection("sessions").get();
  await Promise.all(snap.docs.map((d) => d.ref.delete()));
  if (snap.size > 0) console.log(`Cleared ${snap.size} existing session doc(s).`);
}

async function clearExistingStoryCards(db: FirebaseFirestore.Firestore) {
  const snap = await db.collection("storyCards").get();
  await Promise.all(snap.docs.map((d) => d.ref.delete()));
  if (snap.size > 0) console.log(`Cleared ${snap.size} existing story card doc(s).`);
}

async function seed() {
  const db = getFirestore();

  console.log(agendaDraft._status);

  await clearExistingSessions(db);
  await clearExistingStoryCards(db);

  for (const day of days) {
    await db.collection("days").doc(day.dayId).set(
      {
        dayNumber: day.dayNumber,
        date: day.date,
        title: day.title,
        teaser: day.teaser,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    console.log(`Seeded ${day.dayId}`);
  }

  // Deterministic doc IDs (dayId + index) so re-running after an edit
  // updates existing docs in place rather than accumulating duplicates.
  const perDayCount = new Map<string, number>();
  for (const session of sessions) {
    const index = perDayCount.get(session.dayId) ?? 0;
    perDayCount.set(session.dayId, index + 1);
    const sessionId = `${session.dayId}-item-${String(index + 1).padStart(2, "0")}`;

    await db
      .collection("sessions")
      .doc(sessionId)
      .set(
        {
          dayId: session.dayId,
          title: session.title,
          startTime: Timestamp.fromDate(startTimeFor(session)),
          materials: [],
          personalizedStops: personalizedStopsFor(session),
          excludeMembers: session.excludeMembers ?? [],
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    console.log(`Seeded ${sessionId} — ${session.time} ${session.title.en}`);
  }

  // Deterministic doc IDs (dayId + category + index within that pair) —
  // same reasoning as sessions above.
  const perCategoryCount = new Map<string, number>();
  for (const card of storyCards) {
    const key = `${card.dayId}:${card.category}`;
    const index = perCategoryCount.get(key) ?? 0;
    perCategoryCount.set(key, index + 1);
    const order = index + 1;
    const cardId = `${card.dayId}-${card.category}-${String(order).padStart(2, "0")}`;

    await db
      .collection("storyCards")
      .doc(cardId)
      .set(
        {
          dayId: card.dayId,
          category: card.category,
          order,
          title: card.title,
          slides: card.slides,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    console.log(`Seeded ${cardId} — ${card.title.en}`);
  }

  console.log("Done. This is DRAFT/CONCEPT agenda content — see agenda-draft.json to update.");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
