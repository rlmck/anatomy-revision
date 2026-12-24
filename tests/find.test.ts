import { expect, it } from "vitest";
import { find } from "../src/find";

const first = (q: string) => find(q)[0]?.id;

it("finds something for a nerve root, and for a phrase with small words in it", () => {
  for (const q of ["C5", "L4", "S1", "C5 C6", "range of motion", "of"]) expect(find(q).length, q).toBeGreaterThan(0);
});

it("forgives two letters the wrong way round", () => {
  expect(first("deltiod")).toBe("msk:deltoid");
  expect(first("patlela")).toBe("msk:patella");
  expect(first("scaitic")).toBe("neuro:sciatic-nerve");
});

it("understands American spellings", () => {
  expect(first("gray matter")).toBe("neuro:grey-matter");
  expect(first("purkinje fibers")).toBe("cardio:purkinje-fibres");
  expect(first("hemoglobin")).toBe(first("haemoglobin"));
});
