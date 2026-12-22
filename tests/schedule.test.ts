import { expect, it } from "vitest";
import { DAY } from "../src/dates";
import { isDue, isLearnt, quizFirst, quizRight, review } from "../src/schedule";

const T = new Date(2026, 11, 23, 19).getTime();
const learntCard = () => review(review(undefined, "a", true, T), "a", true, T + 3 * DAY);

it("needs right answers on two different days to be learnt", () => {
  const once = review(undefined, "a", true, T);
  expect(isLearnt(once, T)).toBe(false);
  expect(isLearnt(review(once, "a", true, T + 60_000), T + 60_000)).toBe(false);
  const twice = review(once, "a", true, T + 3 * DAY);
  expect(isLearnt(twice, T + 3 * DAY)).toBe(true);
  expect(isLearnt(twice, T + 400 * DAY)).toBe(false); // long forgotten by then
});

it("starts the count again after a miss", () => {
  const missed = review(learntCard(), "a", false, T + 10 * DAY);
  expect(missed.recallDays).toBe(0);
  expect(isLearnt(missed, T + 10 * DAY)).toBe(false);
  expect(missed).toMatchObject({ right: 2, wrong: 1, lapses: 1 });
});

it("lets a right quiz answer move the date a little, once, and never count towards learnt", () => {
  const card = learntCard();
  const now = T + 4 * DAY;
  const lucky = quizRight(card, now);
  expect(lucky.due).toBeGreaterThan(card.due);
  expect(lucky.due - card.due).toBeLessThan(card.interval * 0.3 * DAY);
  expect(quizRight(lucky, now).due).toBe(lucky.due);

  let fresh = review(undefined, "b", true, T);
  for (let i = 1; i < 9; i++) fresh = quizRight(fresh, T + i * DAY);
  expect(fresh.recallDays).toBe(1);
  expect(isLearnt(fresh, T + 9 * DAY)).toBe(false);
});

it("lets a card that keeps coming up in quizzes keep moving, without ever being learnt", () => {
  let rec = quizFirst("a", T);
  expect(isDue(rec, "2026-12-24")).toBe(true);
  for (let d = 1; d < 12; d++) {
    const now = T + d * DAY;
    if (rec.due <= now) rec = quizRight(rec, now);
    expect(rec.due).toBeGreaterThan(now);
    expect(isLearnt(rec, now)).toBe(false);
  }
  // Two real recalls after that are enough.
  const once = review(rec, "a", true, T + 13 * DAY);
  expect(isLearnt(review(once, "a", true, T + 15 * DAY), T + 15 * DAY)).toBe(true);
});

it("counts a wrong quiz answer in full", () => {
  const missed = review(learntCard(), "a", false, T + 4 * DAY);
  expect(missed.due).toBeLessThanOrEqual(T + 6 * DAY);
  expect(missed.recallDays).toBe(0);
});

it("treats a card as due for the whole of its day, whatever the hour", () => {
  const rec = { ...review(undefined, "a", true, T), due: new Date(2026, 11, 26, 22).getTime() };
  expect(isDue(rec, "2026-12-25")).toBe(false);
  expect(isDue(rec, "2026-12-26")).toBe(true);
});
