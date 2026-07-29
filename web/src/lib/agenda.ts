export type SessionMaterial = {
  type: "link" | "text";
  label: string;
  url?: string;
  body?: string;
};

// The Instagram-Story-style "What to expect" viewer on Home. Ordered,
// mixed-type slides — image (full-bleed photo) or text (short caption).
export type StorySlide = { type: "image"; url: string; alt?: string } | { type: "text"; body: string };

export type Session = {
  id: string;
  title: string;
  description?: string;
  host?: string;
  location?: string;
  startTime: string; // ISO
  endTime?: string; // ISO
  materials: SessionMaterial[];
  story: StorySlide[];
};

export type NextDayPreview = { time: string; title: string };

export type TodayResult =
  | { phase: "countdown"; eventStart: string; teaser: string | null; eventDates: string[] }
  | {
      phase: "live";
      dayNumber: 1 | 2 | 3;
      day: { title: string; date: string };
      sessions: Session[];
      dayEnd: string; // ISO — real end of today's window (18:00 Day 3, midnight otherwise)
      currentSessionId: string | null; // the session in progress right now, if any
      tomorrowTeaser: string | null;
      nextDayPreview: NextDayPreview | null;
      eventDates: string[];
    };
