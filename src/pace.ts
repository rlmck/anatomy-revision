/** New cards in a day's session. The same every day, with no date to finish by. */
export const DAILY_NEW = 16;
/** The most new cards in a day once extra time is counted. */
export const MAX_NEW = 20;

export interface Standing {
  /** How many core cards there are, how many have been met at least once, and how many are known. */
  total: number;
  met: number;
  learnt: number;
}
export interface Course {
  lead: string;
  rest: string;
}

/** Where things stand, in plain words. There's no date, countdown or target here, on purpose. Met and known are always told apart. */
export function course({ total, met, learnt }: Standing): Course {
  if (learnt >= total) return { lead: "You know the whole core set.", rest: "A short session now and then keeps it fresh." };
  if (met >= total) return { lead: "You've met every core card.", rest: `You know ${learnt} of the ${total}. Reviews will firm up the rest.` };
  const known = learnt === 0 ? "" : ` and know ${learnt} of them`;
  return { lead: met === 0 ? `There are ${total} core cards to meet.` : `You've met ${met} of the ${total} core cards${known}.`, rest: "A little most days keeps it growing." };
}
