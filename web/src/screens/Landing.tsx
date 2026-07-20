import { useState, type CSSProperties } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/AuthContext";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import styles from "./Landing.module.css";

const containerStyle: CSSProperties = {
  position: "relative",
  minHeight: "100vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  overflow: "hidden",
  background: "linear-gradient(135deg, #1e1b4b, #0f172a)",
  color: "white",
  textAlign: "center",
};

const videoStyle: CSSProperties = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  objectFit: "cover",
  zIndex: 0,
};

const overlayStyle: CSSProperties = {
  position: "relative",
  zIndex: 1,
  padding: "2rem",
};

export default function Landing() {
  const { member, signOut } = useAuth();
  const navigate = useNavigate();
  const lang = useLang();
  const [videoFailed, setVideoFailed] = useState(false);

  return (
    <main style={containerStyle}>
      {/* Drop the real file at web/public/hero-placeholder.mp4 — falls back
          to the gradient background above if it's missing. */}
      {!videoFailed && (
        <video
          style={videoStyle}
          src="/hero-placeholder.mp4"
          autoPlay
          muted
          loop
          playsInline
          onError={() => setVideoFailed(true)}
        />
      )}
      <div style={overlayStyle}>
        <h1 className={styles.heading}>{member?.name}</h1>
        <p>
          <button className={styles.startButton} onClick={() => navigate("/home")}>
            {t(lang, "start")}
          </button>
        </p>
        <button className={styles.signOutButton} onClick={() => signOut()}>
          {t(lang, "signOut")}
        </button>
      </div>
    </main>
  );
}
