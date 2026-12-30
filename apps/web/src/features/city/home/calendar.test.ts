import { describe, expect, it } from "vitest";
import { attendanceMonth } from "./calendar";

describe("attendanceMonth", () => {
  // 30 December 2026 is a Wednesday; the month starts on a Tuesday.
  const now = "2026-12-30T05:00:00Z";

  it("lays the month out from Monday and marks today", () => {
    const month = attendanceMonth(now, "none");
    expect(month.offset).toBe(1);
    expect(month.days).toHaveLength(31);
    expect(month.days[29]).toBe("today");
    expect(month.days[30]).toBe("next");
    expect(month.days[4]).toBe("off"); // Saturday the 5th
  });

  it("invents one late day and two days of vacation", () => {
    const { days, restDays, onTime, workDays } = attendanceMonth(now, "none");
    expect(days.filter((kind) => kind === "late")).toHaveLength(1);
    expect(restDays).toBe(2);
    expect([onTime, workDays]).toEqual([18, 20]);
  });

  it("counts today once the person has arrived", () => {
    expect(attendanceMonth(now, "on-time").onTime).toBe(19);
    expect(attendanceMonth(now, "on-time").days[29]).toBe("ok");
    expect(attendanceMonth(now, "late").days[29]).toBe("late");
  });

  it("uses the Almaty date late in the evening", () => {
    expect(attendanceMonth("2026-12-30T20:00:00Z", "none").days[30]).toBe(
      "today",
    );
  });
});
