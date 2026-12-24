import { describe, expect, it } from "vitest";
import { dayKey } from "../src/dates";
import { course, newPerDay } from "../src/pace";

describe("new cards a day", () => {
  it.each([
    [300, "2026-12-23", 17], // 18 days to introduce them, counting today and 9 January
    [208, "2026-12-22", 11],
    [300, "2026-12-27", 20], // would be 22, so the cap applies
    [300, "2027-01-01", 20],
    [10, "2027-01-08", 5],
    [5, "2027-01-10", 5],
    [100, "2027-01-10", 20],
    [100, "2027-01-11", 8],
    [100, "2027-03-01", 8],
    [3, "2027-03-01", 3],
    [0, "2026-12-23", 0],
  ])("%i left on %s gives %i", (left, day, expected) => expect(newPerDay(left, day)).toBe(expected));
});

describe("course wording", () => {
  it("counts down, then stops", () => {
    expect(course(200, 20, 100, "2026-12-31").lead).toBe("11 days to 11 January, and you're on course.");
    expect(course(200, 20, 100, "2027-01-10").lead).toBe("1 day to 11 January.");
    for (const day of ["2027-01-11", "2027-01-12", "2027-06-01"]) {
      const { lead, rest } = course(200, 20, 100, day);
      expect(lead + rest).not.toMatch(/January|days? to/);
    }
  });
  it("never promises a day that has gone, and says so when everything is known", () => {
    expect(course(313, 200, 5, "2027-01-09").rest).toContain("by 9 January");
    expect(course(313, 200, 5, "2027-01-10").rest).not.toContain("9 January");
    expect(course(313, 313, 0, "2027-01-05").lead).toBe("6 days to 11 January, and you know the whole core set.");
  });
  it("never says anything about being behind", () => {
    for (const day of ["2026-12-23", "2027-01-05", "2027-01-10", "2027-02-01"])
      for (const left of [0, 50, 300]) {
        const { lead, rest } = course(300, 3, left, day);
        expect(lead + rest).not.toMatch(/behind|overdue|late|catch up|missed|backlog/i);
      }
  });
});

it("keeps a session just after midnight on the evening's day", () => {
  expect(dayKey(new Date(2026, 11, 24, 0, 40).getTime())).toBe("2026-12-23");
  expect(dayKey(new Date(2026, 11, 24, 4, 0).getTime())).toBe("2026-12-24");
});
