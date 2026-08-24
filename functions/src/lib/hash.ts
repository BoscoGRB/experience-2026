import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);
const KEY_LENGTH = 64;

// Used for both login tokens and pincodes: same salted-scrypt scheme,
// shared by the seed script (functions/scripts/seedMembers.ts) and the
// auth Cloud Function so a value hashed at seed time verifies at login time.
export async function hashSecret(secret: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = (await scryptAsync(secret, salt, KEY_LENGTH)) as Buffer;
  return `${salt}:${derivedKey.toString("hex")}`;
}

export async function verifySecret(secret: string, stored: string): Promise<boolean> {
  const [salt, hashHex] = stored.split(":");
  if (!salt || !hashHex) return false;
  const derivedKey = (await scryptAsync(secret, salt, KEY_LENGTH)) as Buffer;
  const storedKey = Buffer.from(hashHex, "hex");
  if (storedKey.length !== derivedKey.length) return false;
  return timingSafeEqual(storedKey, derivedKey);
}

// One-way, unsalted — only used to turn a caller IP into a rate-limit key
// without storing the raw IP (minimal logging). Not for secrets.
export function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
