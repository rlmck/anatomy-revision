import { expect, it } from "vitest";
import { cards } from "../src/content";
import { lower } from "../src/words";

it("keeps the capital of a name and of letters", () => {
  for (const s of ["Achilles tendon", "Purkinje fibres", "Trendelenburg sign", "Dupuytren's contracture", "SA node", "C5", "T12 vertebra"]) expect(lower(s)).toBe(s);
  expect(lower("Bundle of His")).toBe("bundle of His");
  expect(lower("A deep vein")).toBe("a deep vein");
  // A new card named after someone has to be added to the list.
  for (const c of cards) if (/^[A-Z][a-z]+'s /.test(c.term)) expect(lower(c.term), c.term).toBe(c.term);
});
