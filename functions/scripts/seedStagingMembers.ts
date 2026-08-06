/**
 * Seeds ONLY a small set of clearly-marked DUMMY test members, one per
 * supported language (en/nl/da/no) -- for the staging environment only.
 *
 * Deliberately separate from seedMembers.ts: staging is a publicly
 * reachable URL, and must never carry the 5 real EGM members' tokens or
 * pincodes. This script has no access to that data at all -- it can't
 * accidentally seed it.
 *
 * Usage (from functions/):
 *   GOOGLE_APPLICATION_CREDENTIALS=./staging-service-account.json \
 *   FIREBASE_PROJECT_ID=egm-experience-staging \
 *   STAGING_OVERRIDE=true \
 *   npx ts-node --transpile-only scripts/seedStagingMembers.ts
 */
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { EVENT_END } from "../src/config";
import { hashSecret } from "../src/lib/hash";

const projectId = process.env.FIREBASE_PROJECT_ID || "sept-1e2g3m";
if (projectId !== "egm-experience-staging") {
  throw new Error(
    `Refusing to run: FIREBASE_PROJECT_ID is "${projectId}", not "egm-experience-staging". ` +
      "This script is staging-only by design."
  );
}

initializeApp({
  credential: applicationDefault(),
  projectId,
});

type StagingDummyMember = {
  memberId: string;
  name: string;
  language: "en" | "nl" | "da" | "no" | "fi" | "pl";
  token: string;
  pincode: string;
};

// One per language, clearly marked, random tokens generated once for this
// staging environment (crypto.randomBytes(18).toString("base64url")).
const STAGING_DUMMY_MEMBERS: StagingDummyMember[] = [
  { memberId: "staging-dummy-en", name: "STAGING DUMMY (EN)", language: "en", token: "3_EGQ9blPa4e-sMzuPIRiaEs", pincode: "1101" },
  { memberId: "staging-dummy-nl", name: "STAGING DUMMY (NL)", language: "nl", token: "Po1I63HGUU87wQnxcmePNFQF", pincode: "1102" },
  { memberId: "staging-dummy-da", name: "STAGING DUMMY (DA)", language: "da", token: "hNzqpUar90EvHHc1aeqQcu_V", pincode: "1103" },
  { memberId: "staging-dummy-no", name: "STAGING DUMMY (NO)", language: "no", token: "eVFHEIyLrZU27dsYN8eTTZHz", pincode: "1104" },
];

// Named staging test accounts for the 3 new attendees (added 2026-08-06) --
// deliberately separate from the generic per-language dummies above, so the
// user can verify these 3 specifically by name (and their reduced
// schedule) on staging, not just "some Finnish account". Still entirely
// staging-local dummy credentials, no connection to the real member data on
// the dev project. member IDs intentionally differ from the dev project's
// (member-peter etc.) -- these are two separate Firebase projects, so
// agenda-draft.json's excludeMembers lists both ID sets for these 3 people.
const STAGING_NEW_MEMBERS: StagingDummyMember[] = [
  { memberId: "staging-peter", name: "Peter (STAGING)", language: "da", token: "gotUzlqtSi1vF3jRDDHYzVco", pincode: "8824" },
  { memberId: "staging-maria", name: "Maria (STAGING)", language: "fi", token: "4BMAJvkToywNLREZyHlGWJ7w", pincode: "9216" },
  { memberId: "staging-maciej", name: "Maciej (STAGING)", language: "pl", token: "c-MkYo3zYi0LpivPULk5rZ-a", pincode: "4136" },
];

async function seed() {
  const auth = getAuth();
  const db = getFirestore();

  for (const member of [...STAGING_DUMMY_MEMBERS, ...STAGING_NEW_MEMBERS]) {
    await auth.createUser({ uid: member.memberId }).catch((err) => {
      if (err.code !== "auth/uid-already-exists") throw err;
    });

    const [tokenHash, pincodeHash] = await Promise.all([hashSecret(member.token), hashSecret(member.pincode)]);

    await db.collection("members").doc(member.memberId).set(
      {
        name: member.name,
        language: member.language,
        tokenHash,
        pincodeHash,
        sessionExpiresAt: Timestamp.fromDate(EVENT_END),
        createdAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    console.log(`Seeded ${member.memberId} (${member.language}) — pincode: ${member.pincode}`);
  }

  console.log("Done. Staging dummy members only -- no real member data seeded.");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
