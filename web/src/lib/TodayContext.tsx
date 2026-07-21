import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { httpsCallable, type FunctionsError } from "firebase/functions";
import { functions } from "../firebase";
import { useAuth } from "./AuthContext";
import type { Session, TodayResult } from "./agenda";

export type TodayError = "expired" | "load-failed";

type TodayState = {
  data: TodayResult | null;
  loading: boolean;
  error: TodayError | null;
  refresh: () => Promise<void>;
  getSession: (id: string) => Session | undefined;
};

const TodayContext = createContext<TodayState | null>(null);

// Deliberately fetched on demand (sign-in, or a screen's own mount effect)
// rather than polled on an interval — a day-boundary rollover (e.g.
// midnight into the next event day) should only ever change what Home/Day
// Planning/Ask Issy show the *next* time they're visited, never interrupt
// whatever's already on screen. Game screens don't use this context at all
// for exactly that reason: they must stay unaffected by agenda day changes.

export function TodayProvider({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const [data, setData] = useState<TodayResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<TodayError | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const getToday = httpsCallable<void, TodayResult>(functions, "getToday");
      const { data } = await getToday();
      setData(data);
    } catch (err) {
      const code = (err as FunctionsError)?.code;
      setError(code === "functions/failed-precondition" ? "expired" : "load-failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === "signed-in") {
      refresh();
    } else {
      setData(null);
    }
  }, [status, refresh]);

  function getSession(id: string) {
    if (data?.phase !== "live") return undefined;
    return data.sessions.find((s) => s.id === id);
  }

  return (
    <TodayContext.Provider value={{ data, loading, error, refresh, getSession }}>
      {children}
    </TodayContext.Provider>
  );
}

export function useToday() {
  const ctx = useContext(TodayContext);
  if (!ctx) throw new Error("useToday must be used within TodayProvider");
  return ctx;
}
