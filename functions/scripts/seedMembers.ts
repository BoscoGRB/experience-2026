/**
 * Seeds member records: the real EGM group, plus DUMMY test members kept
 * around for continued testing (remove DUMMY_MEMBERS before go-live).
 *
 * Nothing in the app assumes a fixed member count — the login Cloud
 * Function (functions/src/auth.ts) validates against whatever's actually
 * in the `members` collection, so adding/removing entries here just works.
 *
 * Usage (from functions/):
 *   GOOGLE_APPLICATION_CREDENTIALS=path/to/service-account.json npm run seed
 * or, if you're logged in via `gcloud auth application-default login`, just:
 *   npm run seed
 *
 * Targets sept-1e2g3m by default. Override with FIREBASE_PROJECT_ID (e.g.
 * to seed a different environment against its own service account key) --
 * this only changes which project the Admin SDK talks to, so pass a
 * matching GOOGLE_APPLICATION_CREDENTIALS for that same project or calls
 * will fail on permissions, not silently land on the wrong project.
 */
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { EVENT_END } from "../src/config";
import { hashSecret } from "../src/lib/hash";

initializeApp({
  credential: applicationDefault(),
  projectId: process.env.FIREBASE_PROJECT_ID || "sept-1e2g3m",
});

type SeedMember = {
  memberId: string;
  name: string;
  language: "en" | "nl" | "da" | "no" | "fi" | "pl";
  token: string;
  pincode: string;
};

// Clearly-marked dummy data — remove once the real members above have been
// tested against and go-live is near.
const DUMMY_MEMBERS: SeedMember[] = [
  { memberId: "member-01", name: "DUMMY Member One", language: "en", token: "DUMMY-TOKEN-AAA111", pincode: "1001" },
  { memberId: "member-02", name: "DUMMY Member Two", language: "en", token: "DUMMY-TOKEN-BBB222", pincode: "1002" },
  { memberId: "member-03", name: "DUMMY Member Three", language: "nl", token: "DUMMY-TOKEN-CCC333", pincode: "1003" },
  { memberId: "member-04", name: "DUMMY Member Four", language: "nl", token: "DUMMY-TOKEN-DDD444", pincode: "1004" },
  { memberId: "member-05", name: "DUMMY Member Five", language: "da", token: "DUMMY-TOKEN-EEE555", pincode: "1005" },
  { memberId: "member-06", name: "DUMMY Member Six", language: "no", token: "DUMMY-TOKEN-FFF666", pincode: "1006" },
];

// The real 5 EGM members. Tokens are 18 random bytes, base64url-encoded
// (crypto.randomBytes(18).toString("base64url")) — generated once, kept
// fixed here so previously shared personal links keep working across
// reseeds. Pincodes are random 4-digit codes, checked for no collisions
// against each other or the dummy set above.
const REAL_MEMBERS: SeedMember[] = [
  { memberId: "member-kasper", name: "Kasper", language: "da", token: "aMe9Nev36oYdm7gFXIpKUV6L", pincode: "2385" },
  { memberId: "member-mads", name: "Mads", language: "da", token: "Nw4dT8-OIKGicv4lNThPx_jb", pincode: "5997" },
  { memberId: "member-troels", name: "Troels", language: "da", token: "4gx3l2yX92MzCk_Iz82hLBjI", pincode: "5307" },
  {
    memberId: "member-carl-frederik",
    name: "Carl-Frederik",
    language: "no",
    token: "a2igr57h9XJ853o9rXgIA4VM",
    pincode: "9904",
  },
  { memberId: "member-liz", name: "Liz", language: "en", token: "n7cdoOwJb8GN6SPNav3NVX-Y", pincode: "3732" },
  // 3 new attendees added 2026-08-06, bringing the group to 8. Job titles
  // not yet known -- deliberately not stored anywhere (there's no
  // role/title field in this schema at all; the "Role" column in
  // handover/STATUS.md's member table is documentation only, never sent to
  // the app). Reduced session schedules for these 3 (fewer sessions than
  // the other 5) are placeholder for now -- see agenda-draft.json's
  // excludeMembers entries and handover/STATUS.md for what's excluded and
  // why, pending the user's real session list.
  { memberId: "member-peter", name: "Peter", language: "da", token: "eYLck14w7MnGxENodO7q_xv0", pincode: "2497" },
  { memberId: "member-maria", name: "Maria", language: "fi", token: "gMFszbjIMO80hMsgY8WX82Hq", pincode: "6071" },
  { memberId: "member-maciej", name: "Maciej", language: "pl", token: "Jm_nF5ZQkBhdCCK-DJ6W4Jtw", pincode: "4487" },
];

const ALL_MEMBERS: SeedMember[] = [...DUMMY_MEMBERS, ...REAL_MEMBERS];

async function seed() {
  const auth = getAuth();
  const db = getFirestore();

  for (const member of ALL_MEMBERS) {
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
        // so Firestore rules can enforce it without a literal date baked
        // into firestore.rules.
        sessionExpiresAt: Timestamp.fromDate(EVENT_END),
        createdAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    console.log(`Seeded ${member.memberId} — token: ${member.token}`);
  }

  console.log("Done.");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
