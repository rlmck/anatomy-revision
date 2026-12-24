import { expect, it } from "vitest";
import { DAY } from "../src/dates";
import { quizRight, type Rec, review, slip } from "../src/schedule";
import { exportText, newer, readProgress } from "../src/transfer";

const T = new Date(2026, 11, 23, 19).getTime();
const merge = (mine: Rec[], text: string) => {
  const here = new Map(mine.map((r) => [r.id, r]));
  for (const r of newer(here, (readProgress(text, T + 9 * DAY) as { records: Rec[] }).records)) here.set(r.id, r);
  return [...here.values()].sort((a, b) => a.id.localeCompare(b.id));
};
const known = (id: string, day: number) => review(undefined, id, true, T + day * DAY);

it("comes back exactly as it went out", () => {
  const records = [known("msk:femur", 0), quizRight(known("msk:tibia", 0), T + DAY), review(known("msk:ulna", 0), "msk:ulna", false, T + 3 * DAY), slip(known("msk:talus", 0), T + 3 * DAY)];
  expect(readProgress(exportText(records, ["msk:femur"], T + 4 * DAY), T + 5 * DAY)).toEqual({ records, flags: ["msk:femur"] });
});

it("keeps the latest answer for each card, whichever way round the files are merged", () => {
  const base = known("msk:femur", 0);
  const phone = [review(base, "msk:femur", false, T + 2 * DAY), known("msk:tibia", 0)];
  const laptop = [review(base, "msk:femur", true, T + 3 * DAY), known("msk:ulna", 1)];
  const a = merge(phone, exportText(laptop, [], T));
  expect(a).toEqual(merge(laptop, exportText(phone, [], T)));
  expect(a.map((r) => r.id)).toEqual(["msk:femur", "msk:tibia", "msk:ulna"]);
  expect(a[0]).toEqual(laptop[0]);
});

it("doesn't let a right quiz guess outrank a later recall, but does keep it when nothing else has changed", () => {
  const base = known("msk:femur", 0);
  const guessed = quizRight(base, T + 4 * DAY);
  const recalled = review(base, "msk:femur", true, T + 2 * DAY);
  expect(merge([guessed], exportText([recalled], [], T))).toEqual([recalled]);
  expect(merge([recalled], exportText([guessed], [], T))).toEqual([recalled]);
  expect(merge([base], exportText([guessed], [], T))).toEqual([guessed]);
});

it("brings in nothing the second time", () => {
  const records = [known("msk:femur", 0)];
  expect(newer(new Map(records.map((r) => [r.id, r])), (readProgress(exportText(records, [], T), T) as { records: Rec[] }).records)).toEqual([]);
});

it("drops damaged records, refuses other files and says when a file is too new", () => {
  const good = known("msk:femur", 0);
  const file = (records: unknown[]) => JSON.stringify({ app: "anatomy-revision", version: 1, records, flags: ["msk:femur", 3, "<b>"] });
  const damaged = [null, 4, {}, { ...good, id: "<img>" }, { ...good, due: null }, { ...good, stability: 0 }, { ...good, difficulty: 99 }, { ...good, right: -1 }, { ...good, started: "today" }, { ...good, lastRecall: 5 }];
  expect(readProgress(file([...damaged, { ...good, extra: "x" }]), T)).toEqual({ records: [good], flags: ["msk:femur"] });
  for (const bad of ["", "hello", "null", "[]", "{}", '{"app":"anatomy-revision"}', '{"app":"other","records":[]}']) expect(readProgress(bad, T)).toBeNull();
  expect(readProgress('{"app":"anatomy-revision","version":2,"records":[]}', T)).toBe("newer");
});

it("doesn't trust a clock that was set ahead", () => {
  const future = known("msk:femur", 400);
  expect(readProgress(exportText([future], [], T), T)).toMatchObject({ records: [{ last: T }] });
});
