import {
  createContext,
  useContext,
  useEffect,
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
  // show it.
  expiredMessage: string | null;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [member, setMember] = useState<MemberProfile | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [expiredMessage, setExpiredMessage] = useState<string | null>(null);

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
            setExpiredMessage("This experience has ended.");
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
          setExpiredMessage("This experience has ended.");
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
    <AuthContext.Provider value={{ user, member, status, expiredMessage, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
