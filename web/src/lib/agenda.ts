export type SessionMaterial = {
  type: "link" | "text";
  label: string;
  url?: string;
  body?: string;
};

// The Instagram-Story-style "What to expect" viewer on Home. Ordered,
// mixed-type slides — image (full-bleed photo) or text (short caption).
export type StorySlide = { type: "image"; url: string; alt?: string } | { type: "text"; body: string };

// Only present on a session that has a personalized sub-schedule (Day 1's
// "Walk the Floor") — already scoped server-side to the signed-in member's
// own order, never another member's.
export type PersonalStop = { stop: string; startTime: string; endTime: string };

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
  personalSchedule?: PersonalStop[];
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
