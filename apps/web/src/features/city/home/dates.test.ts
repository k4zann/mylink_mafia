import { describe, expect, it } from "vitest";
import { dueText, formatTime, formatToday } from "./dates";

describe("dates", () => {
  it("shows Almaty time whatever zone the API or the computer uses", () => {
    expect(formatTime("2026-12-30T05:00:00Z")).toBe("10:00");
    expect(formatTime("2026-12-30T08:53:25.095136+05:00")).toBe("08:53");
    expect(formatToday("2026-12-30T20:00:00Z")).toBe("Четверг, 31 декабря");
  });

  it.each([
    ["2027-01-04", 0, "До 4 января"],
    ["2026-12-29", 1, "Просрочено на 1 день"],
    ["2026-12-27", 3, "Просрочено на 3 дня"],
    ["2026-12-20", 11, "Просрочено на 11 дней"],
  ])("due %s, %i days late", (due, overdue_days, text) => {
    expect(dueText({ due, overdue_days })).toBe(text);
  });
});
