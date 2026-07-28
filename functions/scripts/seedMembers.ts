/**
 * Seeds the 6 EGM member records with DUMMY placeholder data.
 * Replace every value below with real member data before the event.
 *
 * Usage (from functions/):
 *   GOOGLE_APPLICATION_CREDENTIALS=path/to/service-account.json npm run seed
 * or, if you're logged in via `gcloud auth application-default login` /
 * `firebase login`, just:
 *   npm run seed
 */
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { EVENT_END } from "../src/config";
import { hashSecret } from "../src/lib/hash";

initializeApp({
  credential: applicationDefault(),
  projectId: "sept-1e2g3m",
});

type DummyMember = {
  memberId: string;
  name: string;
  language: "en" | "nl" | "da" | "no";
  token: string;
  pincode: string;
};

// Clearly-marked dummy data — replace with the real 6 members before go-live.
const DUMMY_MEMBERS: DummyMember[] = [
  { memberId: "member-01", name: "DUMMY Member One", language: "en", token: "DUMMY-TOKEN-AAA111", pincode: "1001" },
  { memberId: "member-02", name: "DUMMY Member Two", language: "en", token: "DUMMY-TOKEN-BBB222", pincode: "1002" },
  { memberId: "member-03", name: "DUMMY Member Three", language: "nl", token: "DUMMY-TOKEN-CCC333", pincode: "1003" },
  { memberId: "member-04", name: "DUMMY Member Four", language: "nl", token: "DUMMY-TOKEN-DDD444", pincode: "1004" },
  { memberId: "member-05", name: "DUMMY Member Five", language: "da", token: "DUMMY-TOKEN-EEE555", pincode: "1005" },
  { memberId: "member-06", name: "DUMMY Member Six", language: "no", token: "DUMMY-TOKEN-FFF666", pincode: "1006" },
];

async function seed() {
  const auth = getAuth();
  const db = getFirestore();

  for (const member of DUMMY_MEMBERS) {
    await auth
      .createUser({ uid: member.memberId })
      .catch((err) => {
        if (err.code !== "auth/uid-already-exists") throw err;
      });

    const [tokenHash, pincodeHash] = await Promise.all([
      hashSecret(member.token),
      hashSecret(member.pincode),
    ]);

    await db.collection("members").doc(member.memberId).set(
      {
        name: member.name,
        language: member.language,
        tokenHash,
        pincodeHash,
        // Hard session cutoff (functions/src/config.ts). Stored per-member
        // (identical for all 6 today) so Firestore rules can enforce it
        // without a literal date baked into firestore.rules.
        sessionExpiresAt: Timestamp.fromDate(EVENT_END),
        createdAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    console.log(`Seeded ${member.memberId} — token: ${member.token} (DUMMY, share out-of-band)`);
  }

  console.log("Done. These are placeholder credentials — replace before the event.");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
