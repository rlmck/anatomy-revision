import type { Card } from "./content";

type Side = "term" | "definition";
type Random = () => number;

const SKIP = new Set("the and with that this from into its their for are than other each between which one two three four when where has have only not but out onto under over about like".split(" "));
/** The start of each meaningful word, so "front" and "frontal" count as the same. */
const stems = (s: string) =>
  new Set(
    s
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter((w) => w.length >= 3 && !SKIP.has(w))
      .map((w) => (w.length > 3 ? w.replace(/s$/, "") : w).slice(0, 5)),
  );

/**
 * How well a set of wrong options hides the right one, from 0 to 2. If the question says "nerve" and only one answer
 * does too, that answer is obvious: 0. It counts the wrong options that share each word the question gives away.
 */
export function hidden(card: Card, wrong: readonly Card[], side: Side): number {
  const other = side === "term" ? "definition" : "term";
  const answer = stems(card[other]);
  const shared = [...stems(card[side])].filter((w) => answer.has(w));
  const options = wrong.map((c) => stems(c[other]));
  return Math.min(2, ...shared.map((w) => options.filter((o) => o.has(w)).length));
}

/** The right answer and three wrong ones, from the confusions the card names. The likeliest one is kept if it can be. */
export function options(card: Card, cards: readonly Card[], side: Side, random: Random): { ids: string[]; hidden: number } {
  const byId = new Map(cards.map((c) => [c.id, c]));
  const named = (card.confuse ?? []).flatMap((id) => (id !== card.id && byId.has(id) ? [byId.get(id)!] : [])).slice(0, 6);
  let best: Card[][] = [];
  let top = -1;
  const consider = (set: Card[]) => {
    const score = hidden(card, set, side) * 2 + (set.includes(named[0]!) ? 1 : 0);
    if (score > top) [best, top] = [[], score];
    if (score === top) best.push(set);
  };
  if (named.length <= 3) consider(named);
  else for (let a = 0; a < named.length; a++) for (let b = a + 1; b < named.length; b++) for (let c = b + 1; c < named.length; c++) consider([named[a]!, named[b]!, named[c]!]);
  const wrong = best[Math.floor(random() * best.length)]!;
  const ids = [card, ...wrong].map((c) => c.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  }
  return { ids, hidden: hidden(card, wrong, side) };
}

/** Asks from either side at random, unless the other way round hides the answer better. */
export function question(card: Card, cards: readonly Card[], random: Random): { side: Side; options: string[] } {
  const first: Side = random() < 0.5 ? "term" : "definition";
  const a = options(card, cards, first, random);
  if (a.hidden === 2) return { side: first, options: a.ids };
  const second: Side = first === "term" ? "definition" : "term";
  const b = options(card, cards, second, random);
  return b.hidden > a.hidden ? { side: second, options: b.ids } : { side: first, options: a.ids };
}

/** How a card is asked. "What does it mean?" suits a word such as medial, but not a bone or a nerve. */
export function ask(card: Card, side: Side): string {
  const word = card.deck === "found";
  if (side === "definition") return word ? "What's the word for this?" : "What's this called?";
  if (word) return "What does this mean?";
  return card.action || card.topic === "cranial" || card.topic === "nerve" ? "What is this, and what does it do?" : "What is this?";
}
