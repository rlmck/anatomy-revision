import { expect, it } from "vitest";
import { cards } from "../src/content";

const core = cards.filter((c) => c.tier === "core").sort((a, b) => a.rank! - b.rank!);
const WEEK = 16 * 7;

it("keeps muscles, bones and movement ahead of any other subject in every week of new cards", () => {
  for (let i = 0; i + WEEK <= core.length; i += 16) {
    const week = core.slice(i, i + WEEK);
    const share = (...decks: string[]) => week.filter((c) => decks.includes(c.deck)).length / WEEK;
    const from = `from core card ${i + 1}`;
    expect(share("neuro"), from).toBeLessThanOrEqual(1 / 3);
    expect(share("found", "msk"), from).toBeGreaterThan(share("neuro"));
    expect(share("found", "msk"), from).toBeGreaterThanOrEqual(share("cardio"));
  }
});

it("teaches the basics of the nervous system before what leans on them", () => {
  const at = (id: string) => {
    const i = core.findIndex((c) => c.id === `neuro:${id}`);
    expect(i, id).toBeGreaterThanOrEqual(0);
    return i;
  };
  for (const [first, then] of [["neuron", "axon"], ["axon", "node-of-ranvier"], ["synapse", "synaptic-cleft"], ["action-potential", "depolarisation"], ["upper-motor-neuron", "spasticity"], ["lower-motor-neuron", "hypotonia"], ["spinal-cord", "anterior-horn"]] as const)
    expect(at(first), `${first} before ${then}`).toBeLessThan(at(then));
});
