import type { Language } from "../i18n";

export type SessionMaterial = {
  type: "link" | "text";
  label: string;
  url?: string;
  body?: string;
};

// The Instagram-Story-style "What to expect" viewer on Home. Ordered,
// mixed-type slides — image (full-bleed photo, optionally with a caption
// rendered by the app itself — see StoryViewer) or text (full-screen
// caption on its own). An image's caption is deliberately real, separately
// authored copy (heading/body strings) rather than text baked into the
// photo file: baked-in text doesn't survive this app's per-device
// image framing (confirmed by testing — a landscape photo with text baked
// near an edge gets awkwardly cropped on some viewports) and can't be
// localized, unlike everything else in this app.
export type StorySlide =
  | { type: "image"; url: string; alt?: string; caption?: { heading: string; body?: string } }
  | { type: "text"; body: string };

// Only present on a session that has a personalized sub-schedule (Day 1's
// "Walk the Floor") — already scoped server-side to the signed-in member's
// own order, never another member's.
export type PersonalStop = { stop: string; startTime: string; endTime: string };

// Session titles are authored per-language (same source data as the rest
// of the agenda), so the server sends every variant and the client picks
// one — same pattern as the static i18n dictionaries, and respects the
// header's language switcher rather than freezing on the member's stored
// language. Only `en` is required: agenda *content* (session titles, unlike
// the static UI dictionaries) isn't authored in every supported language
// from day one — e.g. Finnish/Polish were added as UI languages without
// re-translating 30+ existing session titles — so `localize()` needs a
// guaranteed fallback rather than assuming every key is always present.
export type LocalizedText = { en: string } & Partial<Record<Exclude<Language, "en">, string>>;

export function localize(text: LocalizedText, lang: Language): string {
  return text[lang] ?? text.en;
}

export type Session = {
  id: string;
  title: LocalizedText;
  description?: string;
  host?: string;
  location?: string;
  startTime: string; // ISO
  endTime?: string; // ISO
  materials: SessionMaterial[];
  personalSchedule?: PersonalStop[];
};

export type NextDayPreview = { time: string; title: LocalizedText };

// Independent of sessions — the "What to expect" story viewer is now
// organized into 3 time-gated categories per day rather than one card per
// session. See functions/src/config.ts's storyUnlockThresholds for the
// 05:00/11:00/16:00 unlock times this mirrors.
export type StoryCategory = "start" | "mid" | "end";

export type StoryCard = { id: string; title: LocalizedText; slides: StorySlide[] };

export type StoryCategorySection = {
  dayNumber: 1 | 2 | 3;
  category: StoryCategory;
  unlocksAt: string; // ISO
  unlocked: boolean;
  cards: StoryCard[]; // always [] while unlocked is false — never sent early
};

export type TodayResult =
  | { phase: "countdown"; eventStart: string; teaser: string | null; eventDates: string[] }
  | {
      phase: "live";
      dayNumber: 1 | 2 | 3;
      day: { title: LocalizedText; date: string };
      sessions: Session[];
      dayEnd: string; // ISO — real end of today's window (18:00 Day 3, midnight otherwise)
      currentSessionId: string | null; // the session in progress right now, if any
      tomorrowTeaser: string | null;
      nextDayPreview: NextDayPreview | null;
      eventDates: string[];
      // Accumulates every day up to and including today (not just today) --
      // 3 entries per day, chronological (day, then start/mid/end) order.
      storyCategories: StoryCategorySection[];
    };
