import { expect, it } from "vitest";
import { givenDay, goalProgress, goalShare, workdaysText } from "./goal-text";

it("groups the digits", () => {
  expect(goalProgress({ links: 4792, target: 4800 })).toBe(
    "4\u00a0792 из 4\u00a0800",
  );
});

it.each([
  [2400, "active", 0.5],
  [4792, "active", 0.98],
  [4800, "reached", 1],
  [4800, "given", 1],
] as const)("fills the bar for %i links, %s", (links, state, share) => {
  expect(goalShare({ links, target: 4800, state })).toBe(share);
});

it("counts workdays", () => {
  expect(workdaysText(1)).toBe("При обычном темпе ещё 1 рабочий день");
  expect(workdaysText(12)).toBe("При обычном темпе ещё 12 рабочих дней");
});

it("shows the day in Almaty", () => {
  expect(givenDay("2026-12-29T20:00:00Z")).toBe("30 декабря");
});
