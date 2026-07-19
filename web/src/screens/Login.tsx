import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { httpsCallable, type FunctionsError } from "firebase/functions";
import { signInWithCustomToken } from "firebase/auth";
import { auth, functions } from "../firebase";
import { useAuth } from "../lib/AuthContext";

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

  if (urlToken) {
    return (
      <main>
        {submitting && <p>Signing you in…</p>}
        {!submitting && error && <p role="alert">{error}</p>}
      </main>
    );
  }

  return (
    <main>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          attemptLogin({ pincode });
        }}
      >
        <label htmlFor="pincode">Enter your 4-digit pincode</label>
        <input
          id="pincode"
          inputMode="numeric"
          pattern="[0-9]{4}"
          maxLength={4}
          autoComplete="one-time-code"
          value={pincode}
          onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 4))}
          autoFocus
        />
        <button type="submit" disabled={submitting || pincode.length !== 4}>
          Continue
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
