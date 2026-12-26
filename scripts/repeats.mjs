// Whether the back of a flashcard only says what the front did, whichever way round it's asked. Used by the card index and
// the content check, so every card is looked at each time, and a new one is caught.
const SMALL = new Set("the and with that this from into its it's their for are was were than other each between which one two three four five when where what has have had only not but out onto under over about like does how many main part body most mostly you your can also they them there these those very usually together".split(" "));
/** The start of each word that matters, so "bend" and "bending" count as the same. */
export const stems = (s) => [...new Set(s.toLowerCase().split(/[^a-z0-9']+/).filter((w) => (w.length > 2 || /\d/.test(w)) && !SMALL.has(w)).map((w) => w.replace(/s$/, "").slice(0, 5)))];
const shared = (a, b) => { const [x, y] = [stems(a), new Set(stems(b))]; return x.length ? x.filter((w) => y.has(w)).length / x.length : 0; };
// A sentence that gives another name is new, though it often shares words with the first one.
const NAMING = /^(also (called|known|written)|often shortened|short for|\w+ is short for)/i;

/** The owner likes this one's play on its name. */
const LIKED = new Set(["msk:true-ribs"]);

/** What repeats on this card, in words. Nothing when it's fine. `ask` is the question under its name. */
export function repeats(card, ask) {
  const first = card.explanation.split(/(?<=[.!?])\s+/)[0];
  return [
    !ask && "no question of its own",
    shared(card.term, card.definition) === 1 && "name, then a meaning made of the same words",
    ask && shared(card.definition, `${card.term} ${ask}`) === 1 && "name and question already say the whole answer",
    !LIKED.has(card.id) && !NAMING.test(first) && shared(first, `${card.term} ${card.definition}`) >= 0.6 && "meaning, then a back that opens with the same words",
  ].filter(Boolean);
}
