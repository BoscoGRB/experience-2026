import { t, type Language } from "../i18n";
import { localize, type Session } from "./agenda";

// Deterministic keyword matching only — no AI call. Issy's logistics Q&A
// answers exactly 3 things (next session, location, host), always about
// the next upcoming session in `sessions`, using data already fetched via
// getToday. Order matters: a question can contain more than one keyword
// set ("where's the next session?" matches both location and next), and
// the more specific ask (location/host) should win over the generic one.
const KEYWORDS: Record<Language, { next: RegExp; location: RegExp; host: RegExp }> = {
  en: {
    next: /\b(next|upcoming|when)\b/i,
    location: /\b(where|location|room|venue|place)\b/i,
    host: /\b(who|host|hosting|speaker|presenter)\b/i,
  },
  nl: {
    next: /\b(volgende|hierna|wanneer|straks)\b/i,
    location: /\b(waar|locatie|ruimte|zaal|plek)\b/i,
    host: /\b(wie|host|gastheer|gastvrouw|spreker)\b/i,
  },
  da: {
    next: /\b(næste|derefter|hvornår)\b/i,
    location: /\b(hvor|lokation|lokale|sted)\b/i,
    host: /\b(hvem|vært|host|taler|oplægsholder)\b/i,
  },
  no: {
    next: /\b(neste|kommende|når)\b/i,
    location: /\b(hvor|sted|rom|plass|lokale)\b/i,
    host: /\b(hvem|vert|arrangør|taler|foredragsholder)\b/i,
  },
  // `\b` is ASCII-only in JS regex (it's defined off `\w`, which doesn't
  // include letters like ä/ö/ą/ł) — a keyword ending in one, e.g. Finnish
  // "missä", would silently never match with a trailing `\b` (confirmed by
  // testing: the boundary check between "ä" and following whitespace
  // fails, since neither side counts as `\w`). Finnish and Polish both
  // have keywords starting or ending in such letters, so these two use an
  // explicit Unicode-aware boundary (`\p{L}` = any letter in any script)
  // via lookaround instead of `\b`.
  fi: {
    next: /(?<!\p{L})(seuraava|seuraavaksi|seuraavana|tuleva|milloin)(?!\p{L})/iu,
    location: /(?<!\p{L})(missä|sijainti|paikka|tila|huone|sali)(?!\p{L})/iu,
    host: /(?<!\p{L})(kuka|vetää|vetäjä|isäntä|puhuja|esiintyjä)(?!\p{L})/iu,
  },
  pl: {
    next: /(?<!\p{L})(następne|następny|następna|kolejne|kolejny|kiedy|dalej)(?!\p{L})/iu,
    location: /(?<!\p{L})(gdzie|lokalizacja|miejsce|sala|pomieszczenie)(?!\p{L})/iu,
    host: /(?<!\p{L})(kto|prowadzi|prowadzący|gospodarz|mówca|prelegent)(?!\p{L})/iu,
  },
};

// Sessions no longer carry an end time (the draft agenda is time+title
// only), so "upcoming" is simply "hasn't started yet" — the previous
// endTime-based filter would silently return nothing once every session's
// endTime field stopped being set.
function nextUpcomingSession(sessions: Session[], now: number): Session | undefined {
  return sessions
    .filter((s) => new Date(s.startTime).getTime() > now)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))[0];
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function answerLogistics(
  question: string,
  lang: Language,
  sessions: Session[],
  tomorrowTeaser: string | null,
  now: number = Date.now()
): string {
  const kw = KEYWORDS[lang] ?? KEYWORDS.en;
  const asksLocation = kw.location.test(question);
  const asksHost = kw.host.test(question);
  const asksNext = kw.next.test(question);

  if (!asksLocation && !asksHost && !asksNext) {
    return t(lang, "issyLogisticsFallback");
  }

  const session = nextUpcomingSession(sessions, now);
  if (!session) {
    return tomorrowTeaser
      ? `${t(lang, "issyNoMoreSessionsToday")} ${t(lang, "tomorrowLabel")}: ${tomorrowTeaser}`
      : t(lang, "issyNoMoreSessionsToday");
  }

  if (asksLocation) {
    return session.location
      ? `${t(lang, "issyLocationIntro")} ${session.location}.`
      : t(lang, "issyDetailNotYetAvailable");
  }
  if (asksHost) {
    return session.host ? `${t(lang, "issyHostIntro")} ${session.host}.` : t(lang, "issyDetailNotYetAvailable");
  }
  return `${t(lang, "issyNextSessionIntro")} ${localize(session.title, lang)} — ${formatTime(session.startTime)}.`;
}
