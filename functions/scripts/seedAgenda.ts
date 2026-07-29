/**
 * Seeds days + sessions from agenda-draft.json — a DRAFT/CONCEPT schedule,
 * not final. To update the agenda, edit agenda-draft.json directly (no
 * code changes needed) and re-run this script.
 *
 * Usage (from functions/): npm run seed:agenda
 */
import { applicationDefault, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore, Timestamp } from "firebase-admin/firestore";
import agendaDraft from "./agenda-draft.json";

initializeApp({
  credential: applicationDefault(),
  projectId: "sept-1e2g3m",
});

type DayEntry = {
  dayId: string;
  dayNumber: 1 | 2 | 3;
  date: string;
  title: string;
  teaser: string;
};

type StorySlide = { type: "image"; url: string; alt?: string } | { type: "text"; body: string };

type SessionEntry = {
  dayId: string;
  time: string; // HH:MM, Europe/Amsterdam
  title: string;
  // Instagram-Story-style "What to expect" slides — optional, most items
  // don't have any yet (real photos/copy land later, per item).
  story?: StorySlide[];
};

const days = agendaDraft.days as DayEntry[];
const sessions = agendaDraft.sessions as SessionEntry[];

function startTimeFor(session: SessionEntry): Date {
  const day = days.find((d) => d.dayId === session.dayId);
  if (!day) throw new Error(`No day entry for dayId "${session.dayId}" (session "${session.title}")`);
  return new Date(`${day.date}T${session.time}:00+02:00`);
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

async function seed() {
  const db = getFirestore();

  console.log(agendaDraft._status);

  await clearExistingSessions(db);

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
          story: session.story ?? [],
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    console.log(`Seeded ${sessionId} — ${session.time} ${session.title}`);
  }

  console.log("Done. This is DRAFT/CONCEPT agenda content — see agenda-draft.json to update.");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
