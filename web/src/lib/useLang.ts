import { useAuth } from "./AuthContext";
import type { Language } from "../i18n";

// Language is only known once the member profile has loaded (post-login),
// so Login.tsx (pre-auth) stays hardcoded English — everything after
// sign-in uses this.
export function useLang(): Language {
  return useAuth().member?.language ?? "en";
}
