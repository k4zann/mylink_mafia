import { expect, it } from "vitest";
import type { Thanks } from "../api";
import { recentThanks } from "./recent-thanks";

const thanks = (day: string): Thanks => ({
  id: 1,
  kind: "thanks",
  from_id: 22,
  reason: "helped",
  text: "",
  day,
});

it.each([
  ["Wednesday", "2026-12-30T04:00:00Z", ["2026-12-30", "2026-12-29"]],
  [
    "Monday",
    "2026-12-28T04:00:00Z",
    ["2026-12-28", "2026-12-27", "2026-12-25"],
  ],
  [
    "early morning in Almaty",
    "2026-12-29T20:00:00Z",
    ["2026-12-30", "2026-12-29"],
  ],
])("keeps today and the previous workday: %s", (_, now, days) => {
  const all = [...days, "2026-12-24"].map(thanks);
  expect(recentThanks(all, now).map(({ day }) => day)).toEqual(days);
});
