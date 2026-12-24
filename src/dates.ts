export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

/** A study day runs from 4 am to 4 am, so a session just after midnight still belongs to the evening before. */
const DAY_STARTS = 4 * HOUR;

/** The study day as YYYY-MM-DD in local time. These strings sort in date order. */
export function dayKey(time: number): string {
  const d = new Date(time - DAY_STARTS);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Whole days from one day key to another. */
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);
