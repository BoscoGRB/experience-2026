import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { httpsCallable, type FunctionsError } from "firebase/functions";
import { signInWithCustomToken } from "firebase/auth";
import { auth, functions } from "../firebase";
import { useAuth } from "../lib/AuthContext";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import heartBanner from "../assets/iss-heart-banner.png";
import issLogo from "../assets/iss-125-logo.png";
import styles from "./Login.module.css";

type LoginPayload = { token?: string; pincode?: string };
type LoginResult = { customToken: string };

// "Ended" (past EVENT_END) is handled as a distinct screen state, not just
// another error string — see the `ended` render branch below. Every other
// login failure keeps the existing form-plus-inline-error treatment.
function errorMessage(err: unknown): string {
  const code = (err as FunctionsError)?.code;
  if (code === "functions/resource-exhausted") return "Too many attempts. Please try again later.";
  return "That link or pincode isn't valid.";
}

function isEndedError(err: unknown): boolean {
  return (err as FunctionsError)?.code === "functions/failed-precondition";
}

export default function Login() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { sessionExpired, expiredLanguage } = useAuth();
  const lang = useLang();
  const [pincode, setPincode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [endedFromAttempt, setEndedFromAttempt] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const urlToken = searchParams.get("t");
  // Covers both ways this screen can learn the experience is over: a
  // fresh login attempt rejected server-side (endedFromAttempt), or a
  // session that was already active and just expired (sessionExpired,
  // from AuthContext). expiredLanguage recovers the member's language for
  // the second case specifically — see AuthContext for why the first case
  // has no language to recover.
  const ended = sessionExpired || endedFromAttempt;
  const goodbyeLang = expiredLanguage ?? lang;

  async function attemptLogin(payload: LoginPayload) {
    setSubmitting(true);
    setError(null);
    try {
      const loginFn = httpsCallable<LoginPayload, LoginResult>(functions, "login");
      const { data } = await loginFn(payload);
      await signInWithCustomToken(auth, data.customToken);
      navigate("/", { replace: true });
    } catch (err) {
      if (isEndedError(err)) {
        setEndedFromAttempt(true);
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    if (urlToken) attemptLogin({ token: urlToken });
    // Only rerun if the token in the URL actually changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlToken]);

  const header = (
    <div className={styles.header}>
      <div className={styles.headerGlow} />
      <div className={styles.logoRow}>
        <img src={issLogo} alt="ISS · 125 years" className={styles.logo} />
      </div>
      <img src={heartBanner} alt="ISS from the Heart" className={styles.banner} />
    </div>
  );

  // Takes priority over both the token and pincode branches below -- once
  // the experience has ended there's nothing left to sign in to, so no
  // login field of any kind should be offered, just the goodbye message.
  if (ended) {
    return (
      <main className={styles.page}>
        {header}
        <div className={styles.content}>
          <div className={styles.card}>
            <p className={styles.goodbye}>{t(goodbyeLang, "goodbyeMessage")}</p>
          </div>
        </div>
      </main>
    );
  }

  if (urlToken) {
    return (
      <main className={styles.page}>
        {header}
        <div className={styles.content}>
          <div className={styles.card}>
            {submitting && <p className={styles.status}>Signing you in…</p>}
            {!submitting && error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      {header}
      <div className={styles.content}>
        <div className={styles.card}>
          <form
            className={styles.form}
            onSubmit={(e) => {
              e.preventDefault();
              attemptLogin({ pincode });
            }}
          >
            <label className={styles.label} htmlFor="pincode">
              Enter your 4-digit pincode
            </label>
            <input
              id="pincode"
              className={styles.input}
              inputMode="numeric"
              pattern="[0-9]{4}"
              maxLength={4}
              autoComplete="one-time-code"
              value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 4))}
              autoFocus
            />
            <button type="submit" className={styles.button} disabled={submitting || pincode.length !== 4}>
              Continue
            </button>
          </form>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
