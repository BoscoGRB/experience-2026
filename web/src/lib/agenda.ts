export type SessionMaterial = {
  type: "link" | "text";
  label: string;
  url?: string;
  body?: string;
};

export type Session = {
  id: string;
  title: string;
  description?: string;
  host?: string;
  location?: string;
  startTime: string; // ISO
  endTime?: string; // ISO
  materials: SessionMaterial[];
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
