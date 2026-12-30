import { daysBetween } from "./dates";

export const COURSE_STARTS = "2027-01-11";
/** "Learnt" needs right answers on two days, so the last new card has to arrive before the final day. */
export const LAST_NEW_CARD = "2027-01-09";
export const MAX_NEW = 20;
/** After missed days a session can have this many, so that every core card is still met in time. It makes it a few minutes longer. */
export const MOST_NEW = 25;
/** Once the course has started there's no deadline, so new cards settle to a gentle rate. */
export const STEADY_NEW = 8;

/** Days left to meet new cards in, counting today. */
const daysToMeet = (today: string) => daysBetween(today, LAST_NEW_CARD) + 1;

/** What it would take each day to meet them all in time, however many that is. */
const needed = (notStarted: number, today: string) => Math.ceil(notStarted / Math.max(1, daysToMeet(today)));

/** New cards for a day, given how many hadn't been started when the day began. Worked out afresh each day. */
export function newPerDay(notStarted: number, today: string): number {
  if (today >= COURSE_STARTS) return Math.min(STEADY_NEW, notStarted);
  return Math.min(MOST_NEW, needed(notStarted, today));
}

/** True when even the fullest sessions wouldn't meet every card in time, so extra time should bring new ones too. */
export const isShort = (notStarted: number, today: string) => today < COURSE_STARTS && needed(notStarted, today) > MOST_NEW;

export interface Standing {
  /** How many core cards there are, how many have been met at least once, and how many are known. */
  total: number;
  met: number;
  learnt: number;
  /** Core cards met for the first time today. */
  metToday: number;
}
export interface Course {
  lead: string;
  rest: string;
}

/** Where things stand, in plain words. "On course" is about meeting every card, so met and known are always told apart. Falling short is said as what will be met, never as being behind. */
export function course({ total, met, learnt, metToday }: Standing, today: string): Course {
  const all = learnt >= total;
  const known = learnt === 0 ? "" : ` and know ${learnt} of them`;
  const stand = met === 0 ? `There are ${total} core cards to meet.` : `You've met ${met} of the ${total} core cards${known}.`;
  const days = daysBetween(today, COURSE_STARTS);
  if (days <= 0) return all ? { lead: "You know the whole core set.", rest: "A short session now and then keeps it fresh." } : { lead: stand, rest: "A little most days keeps it growing." };
  const count = days === 1 ? "1 day to 11 January" : `${days} days to 11 January`;
  if (all) return { lead: `${count}, and you know the whole core set.`, rest: "A short session now and then keeps it fresh." };
  const left = total - met;
  if (left === 0) return { lead: `${count}, and you've met every core card.`, rest: `You know ${learnt} of the ${total}. Reviews will firm up the rest.` };

  // Once today's new cards are done, the days left start tomorrow.
  const quota = newPerDay(left + metToday, today);
  const done = metToday >= quota;
  const from = daysToMeet(today) - (done ? 1 : 0);
  if (from < 1) return { lead: `${count}.`, rest: `${stand} The most useful ones come first, so every session counts.` };
  const rate = done ? Math.min(MOST_NEW, Math.ceil(left / from)) : quota;
  const reach = rate * from - (done ? 0 : metToday);
  const a = `${rate === 1 ? "One new one" : `${rate} new ones`} a day${done ? " from tomorrow" : ""}`;
  if (reach >= left) return { lead: `${count}, and you're on course.`, rest: `${stand} ${a} covers the other ${left} by 9 January.` };
  return { lead: `${count}.`, rest: `${stand} ${a} brings that to ${met + reach} by 9 January, the most useful first. Another 10 minutes adds up to 8 more.` };
}
