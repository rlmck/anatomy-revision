import { daysBetween } from "./dates";

export const COURSE_STARTS = "2027-01-11";
/** "Learnt" needs right answers on two days, so the last new card has to arrive before the final day. */
export const LAST_NEW_CARD = "2027-01-09";
export const MAX_NEW = 20;
/** Once the course has started there's no deadline, so new cards settle to a gentle rate. */
export const STEADY_NEW = 8;

/** New cards for a day, given how many hadn't been started when the day began. */
export function newPerDay(notStarted: number, today: string): number {
  if (today >= COURSE_STARTS) return Math.min(STEADY_NEW, notStarted);
  const days = Math.max(1, daysBetween(today, LAST_NEW_CARD) + 1);
  return Math.min(MAX_NEW, Math.ceil(notStarted / days));
}

export interface Course {
  lead: string;
  rest: string;
}

/** Where things stand, in plain words. There is no wording here for being behind, on purpose. */
export function course(total: number, learnt: number, notStartedAtDayStart: number, today: string): Course {
  const know = learnt === 0 ? `There are ${total} core cards.` : `You know ${learnt} of the ${total} core cards.`;
  const days = daysBetween(today, COURSE_STARTS);
  if (days <= 0) {
    const lead = learnt >= total ? "You know the whole core set." : know;
    return { lead, rest: learnt >= total ? "A short session now and then keeps it fresh." : "A little most days keeps it growing." };
  }
  const count = days === 1 ? "1 day to 11 January" : `${days} days to 11 January`;
  if (learnt >= total) return { lead: `${count}, and you know the whole core set.`, rest: "A short session now and then keeps it fresh." };
  if (notStartedAtDayStart === 0) return { lead: `${count}, and you've met every core card.`, rest: `${know} Reviews will firm up the rest.` };
  const rate = newPerDay(notStartedAtDayStart, today);
  const left = Math.max(1, daysBetween(today, LAST_NEW_CARD) + 1);
  if (today <= LAST_NEW_CARD && rate * left >= notStartedAtDayStart)
    return { lead: `${count}, and you're on course.`, rest: `${know} ${rate === 1 ? "One new one" : `${rate} new ones`} a day covers ${learnt === 0 ? "them" : "the rest"} by 9 January.` };
  return { lead: `${count}.`, rest: `${know} The most useful ones come first, so every session counts.` };
}
