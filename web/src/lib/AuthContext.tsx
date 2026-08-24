import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged, signOut as firebaseSignOut, type User } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "../firebase";
import type { Language } from "../i18n";

export type MemberProfile = {
  name: string;
  language: Language;
};

type AuthStatus = "loading" | "signed-out" | "signed-in";

type AuthState = {
  user: User | null;
  member: MemberProfile | null;
  status: AuthStatus;
  // Set when the member doc becomes unreadable while signed in — the
  // Firestore rule's sessionActive() check just denied a read past
  // EVENT_END. Survives the resulting sign-out so the login screen can
  // show the goodbye state instead of the pincode form.
  sessionExpired: boolean;
  // The member's language at the moment their session expired, captured
  // via memberRef below since `member` itself is already cleared to null
  // by the time Login.tsx reads this (the sign-out that follows clears
  // it). Lets the goodbye message render in the member's own language
  // instead of silently falling back to English. Null for a fresh login
  // attempt after EVENT_END, where no member was ever loaded to begin
  // with — that case has no language to recover.
  expiredLanguage: Language | null;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [member, setMember] = useState<MemberProfile | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [sessionExpired, setSessionExpired] = useState(false);
  const [expiredLanguage, setExpiredLanguage] = useState<Language | null>(null);
  const memberRef = useRef<MemberProfile | null>(null);
  memberRef.current = member;

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) {
        setMember(null);
        setStatus("signed-out");
      } else {
        // A fresh sign-in right after a sign-out would otherwise leave
        // `status` stuck at the stale "signed-out" from before, until the
        // member-doc listener below eventually confirms "signed-in" — a
        // real network round-trip. In that gap, RequireAuth would read
        // "signed-out" and bounce straight back to /login (both via
        // `replace`, so silently) even though sign-in already succeeded.
        // "loading" here shows a spinner instead of a false bounce-back.
        setStatus("loading");
      }
    });
  }, []);

  useEffect(() => {
    if (!user) return;

    // The very first listener attach right after signInWithCustomToken can
    // race the ID token propagating to the Firestore connection, producing
    // one transient permission-denied that resolves itself immediately on
    // retry. Only treat a denial as a real (session-expired) rule failure
    // once it survives a couple of quick retries.
    let attempt = 0;
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    function subscribe() {
      unsubscribe = onSnapshot(
        doc(db, "members", user!.uid),
        (snap) => {
          if (cancelled) return;
          if (!snap.exists()) {
            setExpiredLanguage(memberRef.current?.language ?? null);
            setSessionExpired(true);
            firebaseSignOut(auth);
            return;
          }
          setMember(snap.data() as MemberProfile);
          setStatus("signed-in");
        },
        () => {
          if (cancelled) return;
          if (attempt < 2) {
            attempt += 1;
            setTimeout(() => {
              if (!cancelled) subscribe();
            }, 500);
            return;
          }
          setExpiredLanguage(memberRef.current?.language ?? null);
          setSessionExpired(true);
          firebaseSignOut(auth);
        }
      );
    }

    subscribe();
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [user]);

  async function signOut() {
    await firebaseSignOut(auth);
  }

  return (
    <AuthContext.Provider value={{ user, member, status, sessionExpired, expiredLanguage, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
