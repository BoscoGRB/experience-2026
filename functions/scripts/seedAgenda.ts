/**
 * Seeds DUMMY days + sessions for all 3 event days. Replace every value
 * below with the real agenda before the event — nothing here should look
 * like real business content.
 *
 * Usage (from functions/): npm run seed:agenda
 */
import { applicationDefault, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore, Timestamp } from "firebase-admin/firestore";

initializeApp({
  credential: applicationDefault(),
  projectId: "sept-1e2g3m",
});

type DummyDay = {
  dayId: string;
  dayNumber: 1 | 2 | 3;
  date: string;
  title: string;
  teaser: string;
};

type DummySession = {
  sessionId: string;
  dayId: string;
  title: string;
  description: string;
  host: string;
  location: string;
  startTime: string; // ISO, +02:00
  endTime: string; // ISO, +02:00
  materials: Array<{ type: "link" | "text"; label: string; url?: string; body?: string }>;
};

const DUMMY_DAYS: DummyDay[] = [
  {
    dayId: "day-1",
    dayNumber: 1,
    date: "2026-09-01",
    title: "DUMMY Day 1 — Arrival & Opening",
    teaser: "DUMMY: Day 1 kicks off with the opening keynote and welcome workshop.",
  },
  {
    dayId: "day-2",
    dayNumber: 2,
    date: "2026-09-02",
    title: "DUMMY Day 2 — Deep Dives",
    teaser: "DUMMY: Day 2 moves into focused breakout sessions.",
  },
  {
    dayId: "day-3",
    dayNumber: 3,
    date: "2026-09-03",
    title: "DUMMY Day 3 — Closing (ends 18:00)",
    teaser: "DUMMY: Day 3 wraps up with closing reflections before 18:00.",
  },
];

const DUMMY_SESSIONS: DummySession[] = [
  {
    sessionId: "day1-session-1",
    dayId: "day-1",
    title: "DUMMY Opening Keynote",
    description: "DUMMY placeholder description of the opening keynote session.",
    host: "DUMMY Host A",
    location: "DUMMY Main Hall",
    startTime: "2026-09-01T09:30:00+02:00",
    endTime: "2026-09-01T10:30:00+02:00",
    materials: [
      { type: "link", label: "DUMMY Slides", url: "https://example.invalid/dummy-slides" },
      { type: "text", label: "DUMMY Notes", body: "DUMMY placeholder notes text." },
    ],
  },
  {
    sessionId: "day1-session-2",
    dayId: "day-1",
    title: "DUMMY Welcome Workshop",
    description: "DUMMY placeholder description of the welcome workshop.",
    host: "DUMMY Host B",
    location: "DUMMY Room A",
    startTime: "2026-09-01T14:00:00+02:00",
    endTime: "2026-09-01T15:30:00+02:00",
    materials: [{ type: "text", label: "DUMMY Handout", body: "DUMMY placeholder handout text." }],
  },
  {
    sessionId: "day2-session-1",
    dayId: "day-2",
    title: "DUMMY Breakout: Topic A",
    description: "DUMMY placeholder description of breakout topic A.",
    host: "DUMMY Host C",
    location: "DUMMY Room B",
    startTime: "2026-09-02T10:00:00+02:00",
    endTime: "2026-09-02T11:00:00+02:00",
    materials: [{ type: "link", label: "DUMMY Reading", url: "https://example.invalid/dummy-reading" }],
  },
  {
    sessionId: "day2-session-2",
    dayId: "day-2",
    title: "DUMMY Breakout: Topic B",
    description: "DUMMY placeholder description of breakout topic B.",
    host: "DUMMY Host D",
    location: "DUMMY Room C",
    startTime: "2026-09-02T15:00:00+02:00",
    endTime: "2026-09-02T16:00:00+02:00",
    materials: [],
  },
  {
    sessionId: "day3-session-1",
    dayId: "day-3",
    title: "DUMMY Closing Reflections",
    description: "DUMMY placeholder description of the closing session.",
    host: "DUMMY Host A",
    location: "DUMMY Main Hall",
    startTime: "2026-09-03T09:00:00+02:00",
    endTime: "2026-09-03T10:00:00+02:00",
    materials: [{ type: "text", label: "DUMMY Summary", body: "DUMMY placeholder summary text." }],
  },
  {
    sessionId: "day3-session-2",
    dayId: "day-3",
    title: "DUMMY Farewell Session",
    description: "DUMMY placeholder description of the farewell session.",
    host: "DUMMY Host B",
    location: "DUMMY Room A",
    startTime: "2026-09-03T11:00:00+02:00",
    endTime: "2026-09-03T12:00:00+02:00",
    materials: [],
  },
];

async function seed() {
  const db = getFirestore();

  for (const day of DUMMY_DAYS) {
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

  for (const session of DUMMY_SESSIONS) {
    await db
      .collection("sessions")
      .doc(session.sessionId)
      .set(
        {
          dayId: session.dayId,
          title: session.title,
          description: session.description,
          host: session.host,
          location: session.location,
          startTime: Timestamp.fromDate(new Date(session.startTime)),
          endTime: Timestamp.fromDate(new Date(session.endTime)),
          materials: session.materials,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    console.log(`Seeded ${session.sessionId}`);
  }

  console.log("Done. This is DUMMY agenda content — replace before the event.");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
