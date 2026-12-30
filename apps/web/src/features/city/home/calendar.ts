export type DayKind = "off" | "next" | "today" | "ok" | "late" | "rest";

const almaty = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Almaty" });

/**
 * The month of `now` as the attendance calendar shows it. The demo keeps no
 * history, so past days are invented the same way every time: all on time,
 * except one late day and, late in the month, two days of vacation.
 */
export function attendanceMonth(
  now: string,
  today: "none" | "on-time" | "late",
) {
  const [year, month, date] = almaty
    .format(new Date(now))
    .split("-")
    .map(Number);
  const weekday = (day: number) =>
    new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const weekend = (day: number) => [0, 6].includes(weekday(day));
  const length = new Date(Date.UTC(year, month, 0)).getUTCDate();

  const past = Array.from({ length: date - 1 }, (_, i) => i + 1).filter(
    (day) => !weekend(day),
  );
  const late = past[Math.floor(past.length * 0.4)];
  const rest = past.length > 8 ? past.slice(-6, -4) : [];

  const kind = (day: number): DayKind => {
    if (weekend(day)) return "off";
    if (day > date) return "next";
    if (day === date)
      return today === "none" ? "today" : today === "late" ? "late" : "ok";
    if (day === late) return "late";
    return rest.includes(day) ? "rest" : "ok";
  };

  return {
    /** Empty cells before the 1st, in a week that starts on Monday. */
    offset: (weekday(1) + 6) % 7,
    days: Array.from({ length }, (_, i) => kind(i + 1)),
    restDays: rest.length,
    onTime:
      past.length -
      (late === undefined ? 0 : 1) -
      rest.length +
      (today === "on-time" ? 1 : 0),
    workDays: past.length - rest.length + 1,
  };
}
