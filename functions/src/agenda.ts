import { getFirestore, Timestamp, type DocumentSnapshot } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import {
  DAY_BOUNDARIES,
  EVENT_END,
  EVENT_START,
  now as getNow,
  resolveDay,
  storyUnlockThresholds,
  type DayBoundary,
  type StoryCategory,
} from "./config";

interface SessionMaterial {
  type: "link" | "text";
  label: string;
  url?: string;
  body?: string;
}

// The Instagram-Story-style "What to expect" viewer on Home. Ordered,
// mixed-type slides per story card — image (full-bleed photo) or text
// (short caption). Story cards are their own content (see StoryCardDoc),
// independent of agenda sessions.
export type StorySlide =
  | { type: "image"; url: string; alt?: string; caption?: { heading: string; body?: string } }
  | { type: "text"; body: string };

interface PersonalizedStop {
  stop: string;
  startTime: Timestamp;
  endTime: Timestamp;
}

// Session titles are authored once per language (agenda-draft.json ->
// seedAgenda.ts), same as every other piece of app copy — sent to the
// client as-is so it can pick the currently active language (which can
// differ from the member's stored one via the header's language switcher),
// exactly like the static i18n dictionaries. Only `en` is required: newer
// UI languages (Finnish/Polish) don't yet have agenda content authored —
// that's a separate translation pass — so this can't assume every key is
// present; the client's localize() falls back to `en` when a key is missing.
export type LocalizedText = { en: string } & Partial<Record<"nl" | "da" | "no" | "fi" | "pl", string>>;

interface SessionDoc {
  dayId: string;
  title: LocalizedText;
  description?: string;
  host?: string;
  location?: string;
  startTime: Timestamp;
  endTime?: Timestamp;
  materials: SessionMaterial[];
  // Used only by the Day 1 "Personalized Walk the Floor" item, where every
  // member walks the same stops in their own order — keyed by memberId so
  // the whole map can live on one shared session doc without ever being
  // sent to a client as-is. serializeSession() below extracts only the
  // requesting member's own entry.
  personalizedStops?: Record<string, PersonalizedStop[]>;
  // memberIds who do NOT get this session (a reduced schedule for some
  // attendees vs. the full program) — absent/empty means everyone sees it,
  // the default for the ~30 existing sessions authored before this field
  // existed. A deny-list rather than an allow-list deliberately: it only
  // needs touching on the handful of sessions a reduced-schedule member
  // skips, not on every session for everyone else. Filtered out in
  // getToday() below, before serialization — never sent to the client, same
  // treatment as personalizedStops' other-members' entries.
  excludeMembers?: string[];
}

interface StoryCardDoc {
  dayId: string;
  category: StoryCategory;
  order: number;
  title: LocalizedText;
  slides: StorySlide[];
}

// description/host/location/endTime are all optional — the current draft
// agenda only has time + title (materials/location/etc. land later as
// "story content"), so nothing here can assume they're set.
function serializeSession(id: string, data: SessionDoc, memberId: string) {
  const personalStops = data.personalizedStops?.[memberId];
  return {
    id,
    title: data.title,
    description: data.description,
    host: data.host,
    location: data.location,
    startTime: data.startTime.toDate().toISOString(),
    endTime: data.endTime ? data.endTime.toDate().toISOString() : undefined,
    materials: data.materials ?? [],
    personalSchedule: personalStops?.map((s) => ({
      stop: s.stop,
      startTime: s.startTime.toDate().toISOString(),
      endTime: s.endTime.toDate().toISOString(),
    })),
  };
}

// All 3 day docs, in DAY_BOUNDARIES order — fetched unconditionally because
// the visit-pass screen shows the full "1, 2, 3 September" event span in
// both the countdown and live phases, not just whichever day is current.
async function fetchAllDayDocs(db: FirebaseFirestore.Firestore): Promise<DocumentSnapshot[]> {
  return Promise.all(DAY_BOUNDARIES.map((b) => db.collection("days").doc(b.dayId).get()));
}

function eventDatesFrom(dayDocs: DocumentSnapshot[]): string[] {
  return dayDocs.map((d) => (d.data()?.date as string | undefined) ?? "");
}

const CATEGORY_ORDER: StoryCategory[] = ["start", "mid", "end"];

// Story cards accumulate across the whole event rather than being scoped to
// "today" alone — a member on Day 2 should still see Day 1's stories, not
// have them vanish at the day rollover, so by the end of Day 3 the row is
// the full 3-day stretch. Never fetches days *after* today (boundaries is
// always DAY_BOUNDARIES.slice(0, todayDayNumber)) -- future content stays
// genuinely inaccessible, same rule as nextDayPreview below. Each day's
// cards are gated by *that day's own* unlock thresholds (not today's) —
// a past day's thresholds are always already fully passed by construction
// (its own "end" threshold was hours before the next day even started), so
// every one of its cards comes back unlocked with no special-casing needed.
// Returned flat, in chronological (day, then category) order — the client
// renders one continuous row, not grouped by day/category.
async function fetchStoryCategories(db: FirebaseFirestore.Firestore, boundaries: DayBoundary[], nowMs: number) {
  const dayIds = boundaries.map((b) => b.dayId);
  const snap = await db.collection("storyCards").where("dayId", "in", dayIds).get();
  const cardsByDayCategory = new Map<
    string,
    Array<{ id: string; order: number; title: LocalizedText; slides: StorySlide[] }>
  >();
  for (const doc of snap.docs) {
    const data = doc.data() as StoryCardDoc;
    const key = `${data.dayId}:${data.category}`;
    const list = cardsByDayCategory.get(key) ?? [];
    list.push({ id: doc.id, order: data.order, title: data.title, slides: data.slides ?? [] });
    cardsByDayCategory.set(key, list);
  }
  for (const list of cardsByDayCategory.values()) list.sort((a, b) => a.order - b.order);

  return boundaries.flatMap((boundary) => {
    const thresholds = storyUnlockThresholds(boundary);
    return CATEGORY_ORDER.map((category) => {
      const unlocked = nowMs >= thresholds[category];
      const cards = cardsByDayCategory.get(`${boundary.dayId}:${category}`) ?? [];
      return {
        dayNumber: boundary.dayNumber,
        category,
        unlocksAt: new Date(thresholds[category]).toISOString(),
        unlocked,
        cards: unlocked ? cards.map(({ id, title, slides }) => ({ id, title, slides })) : [],
      };
    });
  });
}

// "In progress", not "next upcoming" — a session counts as current from its
// own start until the next session's start; the last session of the day
// runs until dayEndMs (the real end of the day's window), not a guessed
// duration. Computed server-side (using the same testable now()) rather
// than client-side so it's consistent with the rest of the app's "server
// decides time-based state" rule, and so it can be exercised via
// NOW_OVERRIDE in the emulator without waiting for the real clock.
function currentSessionId(
  sessions: Array<{ id: string; startTime: string }>,
  dayEndMs: number,
  nowMs: number
): string | null {
  for (let i = 0; i < sessions.length; i++) {
    const start = new Date(sessions[i].startTime).getTime();
    const end = i + 1 < sessions.length ? new Date(sessions[i + 1].startTime).getTime() : dayEndMs;
    if (nowMs >= start && nowMs < end) return sessions[i].id;
  }
  return null;
}

// Returns exactly what the visit-pass/Home screens (and, by extension,
// Session detail — sessions are only ever looked up within this response)
// are allowed to see right now, based on the server's clock:
//  - before EVENT_START: a countdown only, no agenda content at all
//  - during the event: today's full day + sessions, plus tomorrow's teaser
//  - at/after EVENT_END: rejected (mirrors the login cutoff)
// This is the server-side enforcement the brief requires for progressive
// unlock — the client never decides what "today" is.
export const getToday = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Sign in required.");
  }

  const now = getNow();

  if (now >= EVENT_END.getTime()) {
    throw new HttpsError("failed-precondition", "This experience has ended.");
  }

  const db = getFirestore();
  const dayDocs = await fetchAllDayDocs(db);
  const eventDates = eventDatesFrom(dayDocs);

  if (now < EVENT_START.getTime()) {
    return {
      phase: "countdown" as const,
      eventStart: EVENT_START.toISOString(),
      teaser: (dayDocs[0]?.data()?.teaser as string | undefined) ?? null,
      eventDates,
    };
  }

  const boundary = resolveDay(now);
  if (!boundary) {
    // Unreachable given EVENT_START/EVENT_END bound the 3 windows, but
    // fail closed rather than serve undefined content.
    throw new HttpsError("internal", "Could not resolve the current day.");
  }

  const dayDoc = dayDocs[boundary.dayNumber - 1];
  const sessionsSnap = await db.collection("sessions").where("dayId", "==", boundary.dayId).get();

  const sessions = sessionsSnap.docs
    .filter((d) => !(d.data() as SessionDoc).excludeMembers?.includes(request.auth!.uid))
    .map((d) => serializeSession(d.id, d.data() as SessionDoc, request.auth!.uid))
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const boundariesSoFar = DAY_BOUNDARIES.slice(0, boundary.dayNumber);
  const storyCategories = await fetchStoryCategories(db, boundariesSoFar, now);

  const nextBoundary = DAY_BOUNDARIES.find((d) => d.dayNumber === boundary.dayNumber + 1);
  const nextDayDoc = nextBoundary ? dayDocs[nextBoundary.dayNumber - 1] : null;

  // The one deliberate exception to "tomorrow stays locked": a single
  // time+title heads-up for tomorrow's first item, for practical logistics
  // (what time to be ready). Fetched separately from `sessions` above and
  // never merged into it, so getSession() on the client still can't find
  // it — the rest of tomorrow's agenda stays genuinely inaccessible.
  let nextDayPreview: { time: string; title: LocalizedText } | null = null;
  if (nextBoundary) {
    const nextSessionsSnap = await db.collection("sessions").where("dayId", "==", nextBoundary.dayId).get();
    const nextSessions = nextSessionsSnap.docs
      .map((d) => d.data() as SessionDoc)
      .sort((a, b) => a.startTime.toMillis() - b.startTime.toMillis());
    const first = nextSessions[0];
    if (first) {
      nextDayPreview = { time: first.startTime.toDate().toISOString(), title: first.title };
    }
  }

  return {
    phase: "live" as const,
    dayNumber: boundary.dayNumber,
    day: {
      title: (dayDoc?.data()?.title as LocalizedText | undefined) ?? { en: "", nl: "", da: "", no: "" },
      date: (dayDoc?.data()?.date as string | undefined) ?? "",
    },
    sessions,
    // The real end of today's window (18:00 on Day 3, midnight otherwise) —
    // lets the client treat the last item as "in progress" only until this
    // point, without guessing an arbitrary duration for it.
    dayEnd: boundary.end.toISOString(),
    currentSessionId: currentSessionId(sessions, boundary.end.getTime(), now),
    tomorrowTeaser: (nextDayDoc?.data()?.teaser as string | undefined) ?? null,
    nextDayPreview,
    eventDates,
    storyCategories,
  };
});
