import type { Language } from "../i18n";

const LOCALE: Record<Language, string> = {
  en: "en-GB",
  nl: "nl-NL",
  da: "da-DK",
  no: "nb-NO",
  fi: "fi-FI",
  pl: "pl-PL",
};

// "1, 2, 3 September" style — assumes every event date falls in the same
// month (true for the 3-day Sept 2026 event). Revisit if the event ever
// spans a month boundary.
export function formatEventDateRange(dates: string[], lang: Language): string {
  const valid = dates.filter(Boolean);
  if (valid.length === 0) return "";
  const parsed = valid.map((d) => new Date(`${d}T00:00:00`));
  const days = parsed.map((d) => d.getDate());
  const month = new Intl.DateTimeFormat(LOCALE[lang], { month: "long" }).format(parsed[parsed.length - 1]);
  return `${days.join(", ")} ${month}`;
}
