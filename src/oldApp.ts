import { DAY, dayKey } from "./dates";
import type { Rec } from "./schedule";

/** Days between reviews for each box in the first version of the app. */
const BOX_DAYS = [0, 1, 2, 4, 8, 16, 30];

export interface Imported {
  records: Rec[];
  flags: string[];
}

const count = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const ID = /^[a-z]+:[a-z0-9-]+$/;

/** Reads what the first version saved under `anatomyRefresher2`. Returns null if the text isn't that. */
export function parseOldApp(text: string, now: number): Imported | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
    if (typeof data === "string") data = JSON.parse(data); // copied out of the console with its quotes on
  } catch {
    return null;
  }
  const { prog, flags } = (data ?? {}) as { prog?: unknown; flags?: unknown };
  if (!prog || typeof prog !== "object" || Array.isArray(prog)) return null;

  const records: Rec[] = [];
  for (const [id, raw] of Object.entries(prog)) {
    if (!ID.test(id) || !raw || typeof raw !== "object") continue;
    const p = raw as Record<string, unknown>;
    const right = count(p.right);
    const wrong = count(p.wrong);
    if (!count(p.seen) || right + wrong === 0) continue;
    const box = Math.min(count(p.box), BOX_DAYS.length - 1);
    const interval = BOX_DAYS[box]!;
    const due = typeof p.due === "number" && Number.isFinite(p.due) && p.due > 0 ? p.due : now;
    const last = Math.min(due - interval * DAY, now);
    records.push({
      id,
      due,
      last,
      stability: Math.max(interval, 0.5),
      difficulty: Math.min(9, 4 + (5 * wrong) / (right + wrong)),
      interval,
      reps: right + wrong,
      lapses: wrong,
      // The old app counted quiz guesses and same-day repeats, so its boxes can't show recall on two days.
      recallDays: box > 0 ? 1 : 0,
      lastRecall: box > 0 ? dayKey(last) : null,
      right,
      wrong,
      started: dayKey(last),
    });
  }
  return { records, flags: Array.isArray(flags) ? flags.filter((f): f is string => typeof f === "string" && ID.test(f)) : [] };
}

/** Keeps whichever record of each card was answered most recently. */
export function newer(current: ReadonlyMap<string, Rec>, incoming: Rec[]): Rec[] {
  return incoming.filter((r) => r.last > (current.get(r.id)?.last ?? -Infinity));
}
