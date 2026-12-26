import { expect, it } from "vitest";
import { askOf, type Card, cards } from "../src/content";
import { ask, hidden, question } from "../src/quiz";

const card = (id: string, term: string, definition: string, confuse: string[] = []): Card => ({ id, deck: "d", topic: "t", term, definition, explanation: "", tier: "core", source: "x", confuse });
const seeded = (seed: number) => {
  let x = seed;
  return () => (x = (x * 16807) % 2147483647) / 2147483647;
};

it("notices when only the right answer repeats a word from the question", () => {
  const valve = card("a", "Mitral valve", "Valve between the left atrium and ventricle");
  const artery = card("b", "Aorta", "The largest artery");
  const other = card("c", "Aortic valve", "Valve out of the left ventricle");
  expect(hidden(valve, [artery, artery, artery], "term")).toBe(0);
  expect(hidden(valve, [artery, artery, other], "term")).toBe(1);
  expect(hidden(valve, [other, other, artery], "definition")).toBe(2);
  expect(hidden(card("d", "Frontal plane", "Divides front from back"), [artery], "term")).toBe(0);
});

it("turns a question round when one way would give it away", () => {
  const set = [card("a", "Hip joint", "Joint at the top of the leg", ["b", "c", "d"]), card("b", "Knee joint", "Halfway down"), card("c", "Elbow joint", "Halfway along"), card("d", "Wrist joint", "At the far end")];
  for (let i = 1; i < 20; i++) expect(question(set[0]!, set, seeded(i)).side).toBe("definition");
});

it("never gives away the answer to a live card", () => {
  const bad = new Set<string>();
  for (const c of cards)
    for (let seed = 1; seed <= 12; seed++) {
      const q = question(c, cards, seeded(seed * 7919));
      const wrong = q.options.filter((id) => id !== c.id).map((id) => cards.find((x) => x.id === id)!);
      if (hidden(c, wrong, q.side) === 0) bad.add(c.id);
    }
  expect([...bad]).toEqual([]);
});

it("asks something of its own under every name on a flashcard, and never in a quiz, where it could point to an option", () => {
  for (const c of cards) expect(askOf.get(c.id), c.id).toMatch(/\?$/);
  expect(askOf.get("msk:glenohumeral-joint")).toBe("What kind of joint is it, and which bones meet there?");
  expect(new Set(cards.map((c) => ask(c, "term")))).toEqual(new Set(["What does this mean?", "Which description fits?"]));
});
