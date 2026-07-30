import type { Session } from "./agenda";

export type ActivityType = "travel" | "welcome" | "tour" | "presentation" | "lunch" | "meeting" | "generic";

// Sessions don't carry an explicit category in Firestore — this infers one
// from the title/description just to pick a fitting icon. Order matters:
// more specific words are checked first so e.g. "welcome workshop" reads as
// welcome, not a generic presentation.
const RULES: Array<[ActivityType, RegExp]> = [
  ["travel", /\b(travel|transfer|shuttle|flight|departure|coach|bus)\b/i],
  ["welcome", /\b(welcome|opening|kick[- ]?off|arrival|greet)\b/i],
  ["tour", /\b(tour|visit|walk|excursion|sightseeing)\b/i],
  ["lunch", /\b(lunch|dinner|breakfast|meal|reception|drinks|food)\b/i],
  ["meeting", /\b(meeting|discussion|roundtable|huddle|sync|breakout)\b/i],
  ["presentation", /\b(keynote|presentation|talk|workshop|seminar|pitch|demo)\b/i],
];

// Always keyed off the English title/description, regardless of which
// language is currently displayed — icon choice shouldn't flip depending
// on the active language switcher state.
export function activityType(session: Pick<Session, "title" | "description">): ActivityType {
  const text = `${session.title.en} ${session.description ?? ""}`;
  for (const [type, pattern] of RULES) {
    if (pattern.test(text)) return type;
  }
  return "generic";
}
