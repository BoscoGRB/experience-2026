import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { httpsCallable, type FunctionsError } from "firebase/functions";
import { signInWithCustomToken } from "firebase/auth";
import { auth, functions } from "../firebase";
import { useAuth } from "../lib/AuthContext";
import heartBanner from "../assets/iss-heart-banner.png";
import issLogo from "../assets/iss-125-logo.png";
import styles from "./Login.module.css";

type LoginPayload = { token?: string; pincode?: string };
type LoginResult = { customToken: string };

function errorMessage(err: unknown): string {
  const code = (err as FunctionsError)?.code;
  if (code === "functions/failed-precondition") return "This experience has ended.";
  if (code === "functions/resource-exhausted") return "Too many attempts. Please try again later.";
  return "That link or pincode isn't valid.";
}

export default function Login() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { expiredMessage } = useAuth();
  const [pincode, setPincode] = useState("");
  const [error, setError] = useState<string | null>(expiredMessage);
  const [submitting, setSubmitting] = useState(false);

  const urlToken = searchParams.get("t");

  async function attemptLogin(payload: LoginPayload) {
    setSubmitting(true);
    setError(null);
    try {
      const loginFn = httpsCallable<LoginPayload, LoginResult>(functions, "login");
      const { data } = await loginFn(payload);
      await signInWithCustomToken(auth, data.customToken);
      navigate("/", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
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
