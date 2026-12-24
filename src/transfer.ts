import { type Imported, parseOldApp } from "./oldApp";
import type { Rec } from "./schedule";

const APP = "anatomy-revision";
const VERSION = 1;
const ID = /^[a-z]+:[a-z0-9-]+$/;
const DATE = /^\d{4}-\d\d-\d\d$/;

/** The progress file. The schedule moves with it, so the other device knows exactly when each card is next wanted. */
export function exportText(records: Iterable<Rec>, flags: readonly string[], now: number): string {
  return JSON.stringify({ app: APP, version: VERSION, saved: new Date(now).toISOString(), records: [...records], flags });
}

const number = (v: unknown, min = 0) => typeof v === "number" && Number.isFinite(v) && v >= min;

/** A record from a file, with only the fields this app knows, or null if any of them can't be used. */
function clean(raw: unknown, now: number): Rec | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Rec;
  const counts = [r.interval, r.reps, r.lapses, r.recallDays, r.right, r.wrong];
  if (typeof r.id !== "string" || !ID.test(r.id) || !counts.every((n) => number(n)) || !number(r.due, 1) || !number(r.last, 1)) return null;
  if (!number(r.stability, 0.001) || !number(r.difficulty, 1) || r.difficulty > 10) return null;
  if (typeof r.started !== "string" || !DATE.test(r.started) || !(r.lastRecall === null || (typeof r.lastRecall === "string" && DATE.test(r.lastRecall)))) return null;
  const { id, due, stability, difficulty, interval, reps, lapses, recallDays, lastRecall, right, wrong, started } = r;
  return {
    ...{ id, due, stability, difficulty, interval, reps, lapses, recallDays, lastRecall, right, wrong, started },
    // A device with its clock set ahead would otherwise win every later merge.
    last: Math.min(r.last, now),
    ...(number(r.at, 1) ? { at: Math.min(r.at!, now) } : {}),
    ...(r.nudged === true ? { nudged: true } : {}),
    ...(r.slipped === true ? { slipped: true } : {}),
  };
}

export type Read = Imported | "newer" | null;

/** Reads a progress file from this app or the old one. "newer" means it came from a later version than this. */
export function readProgress(text: string, now: number): Read {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  const d = (data ?? {}) as { app?: unknown; version?: unknown; records?: unknown; flags?: unknown };
  if (d.app !== APP) return parseOldApp(text, now);
  if (typeof d.version === "number" && d.version > VERSION) return "newer";
  if (!Array.isArray(d.records)) return null;
  return {
    records: d.records.map((r) => clean(r, now)).filter((r) => r !== null),
    flags: Array.isArray(d.flags) ? d.flags.filter((f): f is string => typeof f === "string" && ID.test(f)) : [],
  };
}

/**
 * The incoming records that should replace what's here. The latest full answer wins. When both devices share that one,
 * the latest answer in a quiz or a game decides, since a guess shouldn't outrank a real recall.
 */
export function newer(current: ReadonlyMap<string, Rec>, incoming: readonly Rec[]): Rec[] {
  return incoming.filter((r) => {
    const mine = current.get(r.id);
    return !mine || r.last > mine.last || (r.last === mine.last && (r.at ?? r.last) > (mine.at ?? mine.last));
  });
}
