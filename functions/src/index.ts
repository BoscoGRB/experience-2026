import { setGlobalOptions } from "firebase-functions/v2";
import { onCall } from "firebase-functions/v2/https";
import { initializeApp } from "firebase-admin/app";
import { REGION } from "./config";

initializeApp();
setGlobalOptions({ region: REGION });

// Scaffold health check — proves Hosting, Functions (2nd gen, europe-west4)
// and the client SDK are wired together.
export const ping = onCall(() => ({ ok: true, service: "egm-experience-2026" }));

export { login } from "./auth";
export { getToday } from "./agenda";
