import { expect, it } from "vitest";
import { cardById } from "../src/content";
import { find } from "../src/find";
import { glossary, pickOut, wordById } from "../src/glossary";

const words = (t: string) => pickOut(t).flatMap((x) => (typeof x === "string" ? [] : [x.word.id]));
const back = (t: string) => pickOut(t).map((x) => (typeof x === "string" ? x : x.as)).join("");

it("picks out the words in a sentence and changes nothing else about it", () => {
  const t = "Runs from the medial Epicondyle, past two fossae and a fossa, to the lateral malleolus.";
  expect(words(t)).toEqual(["epicondyle", "fossa", "malleolus"]);
  expect(back(t)).toBe(t);
  for (const c of cardById.values()) expect(back(c.explanation)).toBe(c.explanation);
});

it("takes the longest word it can", () => {
  expect(words("It resists valgus force at the knee")).toEqual(["valgus-force"]);
  expect(words("Knees in valgus")).toEqual(["valgus"]);
  expect(words("The lateral epicondyle")).toEqual(["epicondyle"]);
});

it("leaves everyday meanings alone", () => {
  expect(words("The long head of biceps, the spine, the process of healing, a notch for the heart and a strain on the neck")).toEqual([]);
  expect(words("The anterior superior iliac spine and a spinous process")).toEqual(["spine", "process"]);
});

it("has the words the learner asked for, and search finds them however they're spelt", () => {
  for (const [q, id] of [["fossa", "fossa"], ["fossae", "fossa"], ["tubercle", "tubercle"], ["trabecula", "trabecula"], ["malleolus", "malleolus"], ["valgus force", "valgus-force"], ["sulcus", "groove"], ["edema", "oedema"]] as const)
    expect(find(q, 40, (f) => f.kind === "word")[0]?.id, q).toBe(id);
  expect(find("turbecule").map((f) => f.id)).toEqual(expect.arrayContaining(["tubercle", "trabecula"]));
});

it("says what a card says, for a word that has one", () => {
  expect(wordById.get("bursa")!.means).toContain(cardById.get("msk:bursa")!.definition);
  for (const w of glossary.flatMap((g) => g.words)) expect(w.means, w.id).toMatch(/[^.]\.$|[^.]”\.$/);
});
