/**
 * One-off: removes the 6 old DUMMY test members (member-01..member-06)
 * from a project — both their Firestore `members/{id}` doc and their
 * Firebase Auth user. `seedMembers.ts` only adds/updates entries, it
 * never deletes, so this is a separate explicit step (see
 * handover/STATUS.md, production push runbook, step 1).
 *
 * Usage (from functions/):
 *   GOOGLE_APPLICATION_CREDENTIALS=path/to/service-account.json FIREBASE_PROJECT_ID=sept-1e2g3m npx ts-node scripts/removeDummyMembers.ts
 */
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

initializeApp({
  credential: applicationDefault(),
  projectId: process.env.FIREBASE_PROJECT_ID || "sept-1e2g3m",
});

const DUMMY_IDS = [
  "member-01",
  "member-02",
  "member-03",
  "member-04",
  "member-05",
  "member-06",
];

async function remove() {
  const auth = getAuth();
  const db = getFirestore();

  for (const id of DUMMY_IDS) {
    await db.collection("members").doc(id).delete();
    await auth.deleteUser(id).catch((err) => {
      if (err.code !== "auth/user-not-found") throw err;
    });
    console.log(`Removed ${id}`);
  }

  console.log("Done.");
}

remove()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
