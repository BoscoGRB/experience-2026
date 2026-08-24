import { FieldValue, getFirestore } from "firebase-admin/firestore";

type RateLimitOptions = { max: number; windowMs: number };

/**
 * Fixed-window rate limiter backed by a single Firestore doc per key.
 * Used for the unauthenticated login endpoint, keyed by a hash of the
 * caller's IP.
 */
export async function checkRateLimit(
  collection: string,
  key: string,
  { max, windowMs }: RateLimitOptions
): Promise<{ allowed: boolean }> {
  const db = getFirestore();
  const ref = db.collection(collection).doc(key);
  const now = Date.now();

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.data();

    if (!data || now - data.windowStart > windowMs) {
      tx.set(ref, { windowStart: now, count: 1 });
      return { allowed: true };
    }

    if (data.count >= max) {
      return { allowed: false };
    }

    tx.update(ref, { count: FieldValue.increment(1) });
    return { allowed: true };
  });
}
