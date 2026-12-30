import { expect, it } from "vitest";
import { dayKey } from "../src/dates";
import { course } from "../src/pace";

it("tells met and known apart", () => {
  expect(course({ total: 313, met: 153, learnt: 71 }).lead).toBe("You've met 153 of the 313 core cards and know 71 of them.");
  expect(course({ total: 313, met: 16, learnt: 0 }).lead).toBe("You've met 16 of the 313 core cards.");
  expect(course({ total: 313, met: 0, learnt: 0 }).lead).toBe("There are 313 core cards to meet.");
  expect(course({ total: 313, met: 313, learnt: 200 })).toEqual({ lead: "You've met every core card.", rest: "You know 200 of the 313. Reviews will firm up the rest." });
  expect(course({ total: 313, met: 313, learnt: 313 }).lead).toBe("You know the whole core set.");
});

it("never gives a date, a countdown or a target, or says anything about being behind", () => {
  for (const [met, learnt] of [[0, 0], [3, 0], [150, 70], [300, 200], [300, 300]] as const) {
    const { lead, rest } = course({ total: 300, met, learnt });
    expect(lead + rest).not.toMatch(/January|\bdays? to|on course|behind|overdue|late|catch up|missed|backlog/i);
  }
});

it("keeps a session just after midnight on the evening's day", () => {
  expect(dayKey(new Date(2026, 11, 24, 0, 40).getTime())).toBe("2026-12-23");
  expect(dayKey(new Date(2026, 11, 24, 4, 0).getTime())).toBe("2026-12-24");
});
