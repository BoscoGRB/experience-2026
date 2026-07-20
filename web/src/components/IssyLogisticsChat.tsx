import { useState } from "react";
import { useLang } from "../lib/useLang";
import { t } from "../i18n";
import { answerLogistics } from "../lib/issyLogistics";
import type { Session } from "../lib/agenda";
import styles from "./IssyLogisticsChat.module.css";

type Message = { from: "member" | "issy"; text: string };

// Scripted logistics Q&A: matches free text against 3 pre-defined answers
// (next session / location / host) using data already fetched via
// getToday — no AI call, so this never leaves the browser.
export default function IssyLogisticsChat({
  sessions,
  tomorrowTeaser,
  greeting = false,
}: {
  sessions: Session[];
  tomorrowTeaser: string | null;
  greeting?: boolean;
}) {
  const lang = useLang();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");

  function ask(question: string) {
    const trimmed = question.trim();
    if (!trimmed) return;
    const answer = answerLogistics(trimmed, lang, sessions, tomorrowTeaser);
    setMessages((prev) => [...prev, { from: "member", text: trimmed }, { from: "issy", text: answer }]);
    setInput("");
  }

  return (
    <section className={styles.card} aria-label={t(lang, "issyLogisticsHeading")}>
      {greeting && (
        <>
          <h1 className={styles.heading}>{t(lang, "issyLogisticsHeading")}</h1>
          <p className={styles.intro}>{t(lang, "issyGreeting")}</p>
        </>
      )}

      {messages.length > 0 && (
        <div className={styles.messages} aria-live="polite">
          {messages.map((m, i) => (
            <div key={i} className={`${styles.bubbleRow} ${m.from === "member" ? styles.bubbleRowUser : ""}`}>
              <div className={`${styles.bubble} ${m.from === "member" ? styles.bubbleUser : styles.bubbleIssy}`}>
                {m.text}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className={styles.chips}>
        <button type="button" className={styles.chip} onClick={() => ask(t(lang, "issyLogisticsQuickNext"))}>
          {t(lang, "issyLogisticsQuickNext")}
        </button>
        <button type="button" className={styles.chip} onClick={() => ask(t(lang, "issyLogisticsQuickLocation"))}>
          {t(lang, "issyLogisticsQuickLocation")}
        </button>
        <button type="button" className={styles.chip} onClick={() => ask(t(lang, "issyLogisticsQuickHost"))}>
          {t(lang, "issyLogisticsQuickHost")}
        </button>
      </div>

      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
      >
        <label className={styles.srOnlyLabel} htmlFor="issy-logistics-input">
          {t(lang, "issyLogisticsPlaceholder")}
        </label>
        <input
          id="issy-logistics-input"
          className={styles.input}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t(lang, "issyLogisticsPlaceholder")}
        />
        <button type="submit" className={styles.send} disabled={!input.trim()}>
          {t(lang, "issyLogisticsSend")}
        </button>
      </form>
    </section>
  );
}
