import { getFirestore, Timestamp, type DocumentSnapshot } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { DAY_BOUNDARIES, EVENT_END, EVENT_START, resolveDay } from "./config";

interface SessionMaterial {
  type: "link" | "text";
  label: string;
  url?: string;
  body?: string;
}

interface SessionDoc {
  dayId: string;
  title: string;
  description: string;
  host: string;
  location: string;
  startTime: Timestamp;
  endTime: Timestamp;
  materials: SessionMaterial[];
}

function serializeSession(id: string, data: SessionDoc) {
  return {
    id,
    title: data.title,
    description: data.description,
    host: data.host,
    location: data.location,
    startTime: data.startTime.toDate().toISOString(),
    endTime: data.endTime.toDate().toISOString(),
    materials: data.materials ?? [],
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

  const now = Date.now();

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
    .map((d) => serializeSession(d.id, d.data() as SessionDoc))
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const nextBoundary = DAY_BOUNDARIES.find((d) => d.dayNumber === boundary.dayNumber + 1);
  const nextDayDoc = nextBoundary ? dayDocs[nextBoundary.dayNumber - 1] : null;

  return {
    phase: "live" as const,
    dayNumber: boundary.dayNumber,
    day: {
      title: (dayDoc?.data()?.title as string | undefined) ?? "",
      date: (dayDoc?.data()?.date as string | undefined) ?? "",
    },
    sessions,
    tomorrowTeaser: (nextDayDoc?.data()?.teaser as string | undefined) ?? null,
    eventDates,
  };
});
