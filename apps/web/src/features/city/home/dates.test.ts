import { describe, expect, it } from "vitest";
import {
  dueText,
  formatDay,
  formatTime,
  formatToday,
  greeting,
  readingTime,
} from "./dates";

describe("dates", () => {
  it("shows Almaty time whatever zone the API or the computer uses", () => {
    expect(formatTime("2026-12-30T05:00:00Z")).toBe("10:00");
    expect(formatTime("2026-12-30T08:53:25.095136+05:00")).toBe("08:53");
    expect(formatToday("2026-12-30T20:00:00Z")).toBe("Четверг, 31 декабря");
  });

  it("shows a day from a date and from a moment", () => {
    expect(formatDay("2026-12-29")).toBe("29 декабря");
    expect(formatDay("2026-12-29T20:00:00Z")).toBe("30 декабря");
  });

  it("greets by the hour in Almaty", () => {
    expect(greeting("2026-12-30T03:51:00Z")).toBe("Доброе утро");
    expect(greeting("2026-12-30T07:00:00Z")).toBe("Добрый день");
    expect(greeting("2026-12-30T13:00:00Z")).toBe("Добрый вечер");
  });

  it("tells the reading time", () => {
    expect(readingTime(40)).toBe("40 секунд");
    expect(readingTime(60)).toBe("1 минуту");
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
