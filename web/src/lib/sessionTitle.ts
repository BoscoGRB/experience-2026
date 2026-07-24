// The draft agenda encodes "activity — host" as a single title string
// (see functions/scripts/agenda-draft.json) rather than a separate host
// field. Split on the FIRST em-dash only, so a host value that itself
// contains a dash (e.g. "Martin & Linda (TBC — role to confirm)") stays
// intact.
export function splitActivityHost(title: string): { activity: string; host?: string } {
  const separator = " — ";
  const index = title.indexOf(separator);
  if (index === -1) return { activity: title };
  return { activity: title.slice(0, index), host: title.slice(index + separator.length) };
}
