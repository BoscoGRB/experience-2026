import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { EVENT_END } from "./config";
import { sha256Hex, verifySecret } from "./lib/hash";
import { checkRateLimit } from "./lib/rateLimit";

interface LoginRequest {
  token?: string;
  pincode?: string;
}

// 4-digit pincodes are only a 10,000-value keyspace, so brute force is the
// real threat here — this caps guesses per source IP well below what's
// needed to exhaust it in any practical timeframe.
const LOGIN_RATE_LIMIT = { max: 15, windowMs: 15 * 60 * 1000 };

// Exchanges a member's personal link token or 4-digit pincode for a
// Firebase custom token. No open sign-up: this only ever matches against
// whatever member records are currently seeded (see
// functions/scripts/seedMembers.ts) — there's no hardcoded member count to
// keep in sync here. Unauthenticated by design — this *is* how a caller
// becomes authenticated.
export const login = onCall<LoginRequest>(async (request) => {
  const token = request.data?.token?.trim();
  const pincode = request.data?.pincode?.trim();
  const secret = token || pincode;

  if (!secret) {
    throw new HttpsError("invalid-argument", "A token or pincode is required.");
  }

  if (Date.now() >= EVENT_END.getTime()) {
    throw new HttpsError("failed-precondition", "This experience has ended.");
  }

  const ip =
    request.rawRequest.headers["x-forwarded-for"]?.toString().split(",")[0].trim() ||
    request.rawRequest.ip ||
    "unknown";
  const { allowed } = await checkRateLimit("authRateLimits", sha256Hex(ip), LOGIN_RATE_LIMIT);
  if (!allowed) {
    throw new HttpsError("resource-exhausted", "Too many attempts. Please try again later.");
  }

  const membersSnap = await getFirestore().collection("members").get();

  for (const doc of membersSnap.docs) {
    const candidateHash = token ? doc.data().tokenHash : doc.data().pincodeHash;
    if (!candidateHash) continue;
    if (await verifySecret(secret, candidateHash)) {
      const customToken = await getAuth().createCustomToken(doc.id);
      return { customToken };
    }
  }

  // Deliberately identical to the rate-limit-adjacent failure modes above:
  // don't reveal whether a token/pincode was close to correct.
  throw new HttpsError("unauthenticated", "Invalid token or pincode.");
});
