export type SessionMaterial = {
  type: "link" | "text";
  label: string;
  url?: string;
  body?: string;
};

export type Session = {
  id: string;
  title: string;
  description: string;
  host: string;
  location: string;
  startTime: string; // ISO
  endTime: string; // ISO
  materials: SessionMaterial[];
};

export type TodayResult =
  | { phase: "countdown"; eventStart: string; teaser: string | null; eventDates: string[] }
  | {
      phase: "live";
      dayNumber: 1 | 2 | 3;
      day: { title: string; date: string };
      sessions: Session[];
      tomorrowTeaser: string | null;
      eventDates: string[];
    };
