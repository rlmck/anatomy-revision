import "fake-indexeddb/auto";
import { expect, it } from "vitest";
import { DAY } from "../src/dates";
import { parseOldApp } from "../src/oldApp";
import { newer } from "../src/transfer";
import { isLearnt, review } from "../src/schedule";
import { MIGRATIONS, Store } from "../src/store";

const T = new Date(2026, 11, 23, 19).getTime();
const OLD = JSON.stringify({
  mode: "flash",
  prog: {
    "msk:deltoid": { box: 3, due: T + 2 * DAY, seen: 5, right: 4, wrong: 1 },
    "msk:femur": { box: 0, due: T - DAY, seen: 2, right: 0, wrong: 2 },
    "msk:tibia": { box: 0, due: 0, seen: 0, right: 0, wrong: 0 },
    "cardio:p-wave": { box: 6, due: T + 20 * DAY, seen: 6, right: 6, wrong: 0 },
    "<script>": { box: 1, due: T, seen: 1, right: 1, wrong: 0 },
    "msk:ulna": { box: "x", due: null, seen: 1, right: 1, wrong: "?" },
  },
  flags: ["msk:deltoid", 7],
});

it("reads the old app's progress", () => {
  const { records, flags } = parseOldApp(OLD, T)!;
  expect(records.map((r) => r.id)).toEqual(["msk:deltoid", "msk:femur", "cardio:p-wave", "msk:ulna"]);
  expect(records[0]).toMatchObject({ due: T + 2 * DAY, last: T - 2 * DAY, interval: 4, right: 4, wrong: 1, recallDays: 1 });
  expect(flags).toEqual(["msk:deltoid"]);
  // One more recall here, on a new day, is enough.
  expect(isLearnt(review(records[0], "msk:deltoid", true, T), T)).toBe(true);
  // Every number has to be usable, or the scheduler would spread NaN through the saved data.
  for (const r of records) for (const v of Object.values(review(r, r.id, true, T))) expect(v).not.toBeNaN();
});

it("accepts the text with its console quotes on, and refuses anything else", () => {
  expect(parseOldApp(JSON.stringify(OLD), T)?.records).toHaveLength(4);
  for (const bad of ["", "hello", "null", "[]", "{}", '{"prog":[]}', '{"prog":3}', "12"]) expect(parseOldApp(bad, T)).toBeNull();
});

it("keeps the most recent answer for each card when merging", () => {
  const { records } = parseOldApp(OLD, T)!;
  const mine = new Map([["msk:deltoid", review(undefined, "msk:deltoid", false, T)]]);
  expect(newer(mine, records).map((r) => r.id)).not.toContain("msk:deltoid");
  expect(newer(new Map([["msk:deltoid", { ...records[0]!, last: 5 }]]), records).map((r) => r.id)).toContain("msk:deltoid");
});

it("keeps everything when a later version changes how data is stored", async () => {
  const v1 = await Store.open("update-test");
  const { records, flags } = parseOldApp(OLD, T)!;
  const session = { day: "2026-12-23", more: false, pos: 1, finished: false, steps: [{ kind: "new" as const, id: "msk:femur", side: "term" as const }] };
  await v1.save({ records, flags, session });
  v1.close();

  const v3 = await Store.open("update-test", [...MIGRATIONS, (db) => void db.createObjectStore("later" as "kv"), async (_db, tx) => void (await tx.objectStore("kv").put(1, "seen"))]);
  const saved = await v3.load();
  expect([...saved.records.values()].sort((a, b) => a.id.localeCompare(b.id))).toEqual([...records].sort((a, b) => a.id.localeCompare(b.id)));
  expect(saved.flags).toEqual(flags);
  expect(saved.session).toEqual(session);
  expect(saved).toMatchObject({ practice: null, mode: "mixed" });
  v3.close();
});

it("still runs when the browser won't store anything", async () => {
  const real = indexedDB.open;
  indexedDB.open = () => {
    throw new Error("blocked");
  };
  const store = await Store.open("blocked");
  indexedDB.open = real;
  expect(store.saves).toBe(false);
  await store.save({ flags: ["a"] });
  expect((await store.load()).flags).toEqual([]);
});
