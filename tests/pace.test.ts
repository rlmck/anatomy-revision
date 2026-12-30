import { describe, expect, it } from "vitest";
import { dayKey } from "../src/dates";
import { course, newPerDay } from "../src/pace";

describe("new cards a day", () => {
  it.each([
    [300, "2026-12-23", 17], // 18 days to introduce them, counting today and 9 January
    [208, "2026-12-22", 11],
    [300, "2026-12-27", 22], // days were missed, so there are more each day
    [300, "2027-01-01", 25], // would be 34, so the cap applies
    [10, "2027-01-08", 5],
    [5, "2027-01-10", 5],
    [100, "2027-01-10", 25],
    [100, "2027-01-11", 8],
    [100, "2027-03-01", 8],
    [3, "2027-03-01", 3],
    [0, "2026-12-23", 0],
  ])("%i left on %s gives %i", (left, day, expected) => expect(newPerDay(left, day)).toBe(expected));
});

describe("course wording", () => {
  const at = (total: number, met: number, learnt: number, metToday: number, day: string) => course({ total, met, learnt, metToday }, day);
  it("tells met and known apart, with figures that add up", () => {
    expect(at(313, 153, 71, 16, "2026-12-30")).toEqual({
      lead: "12 days to 11 January, and you're on course.",
      rest: "You've met 153 of the 313 core cards and know 71 of them. 16 new ones a day from tomorrow covers the other 160 by 9 January.",
    });
    expect(at(313, 137, 60, 0, "2026-12-30").rest).toBe("You've met 137 of the 313 core cards and know 60 of them. 16 new ones a day covers the other 176 by 9 January.");
  });
  it("only says on course when following the plan does meet them all", () => {
    for (let d = 23; d <= 40; d++) {
      const day = dayKey(new Date(2026, 11, d, 19).getTime());
      for (let met = 0; met < 313; met += 7)
        for (const metToday of [0, 5, 16, 30].filter((n) => n <= met)) {
          const { lead } = at(313, met, 0, metToday, day);
          // Play the plan through: today's cards, then each day's worked out afresh.
          let left = 313 - met;
          for (let e = d; e <= 40; e++) {
            const today = e === d ? metToday : 0;
            left -= Math.max(0, Math.min(left, newPerDay(left + today, dayKey(new Date(2026, 11, e, 19).getTime())) - today));
          }
          expect([day, met, metToday, lead.includes("on course")]).toEqual([day, met, metToday, left === 0]);
        }
    }
  });
  it("says how far it will get when that isn't all of them", () => {
    const { lead, rest } = at(313, 20, 0, 0, "2027-01-04");
    expect(lead).toBe("7 days to 11 January.");
    expect(rest).toContain("25 new ones a day brings that to 170 by 9 January");
  });
  it("counts down, then stops", () => {
    expect(at(200, 100, 20, 0, "2026-12-31").lead).toBe("11 days to 11 January, and you're on course.");
    expect(at(200, 100, 20, 0, "2027-01-10").lead).toBe("1 day to 11 January.");
    for (const day of ["2027-01-11", "2027-01-12", "2027-06-01"]) {
      const { lead, rest } = at(200, 100, 20, 0, day);
      expect(lead + rest).not.toMatch(/January|days? to/);
    }
  });
  it("never promises a day that has gone, and says so when everything is met or known", () => {
    expect(at(313, 308, 200, 0, "2027-01-09").rest).toContain("by 9 January");
    expect(at(313, 308, 200, 0, "2027-01-10").rest).not.toContain("9 January");
    expect(at(313, 313, 200, 5, "2027-01-05").lead).toBe("6 days to 11 January, and you've met every core card.");
    expect(at(313, 313, 313, 0, "2027-01-05").lead).toBe("6 days to 11 January, and you know the whole core set.");
  });
  it("never says anything about being behind", () => {
    for (const day of ["2026-12-23", "2027-01-05", "2027-01-10", "2027-02-01"])
      for (const met of [3, 250, 300]) {
        const { lead, rest } = at(300, met, 3, 0, day);
        expect(lead + rest).not.toMatch(/behind|overdue|late|catch up|missed|backlog/i);
      }
  });
});

it("keeps a session just after midnight on the evening's day", () => {
  expect(dayKey(new Date(2026, 11, 24, 0, 40).getTime())).toBe("2026-12-23");
  expect(dayKey(new Date(2026, 11, 24, 4, 0).getTime())).toBe("2026-12-24");
});
