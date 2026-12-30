import type { Thanks } from "../api";

const DAY = 24 * 60 * 60 * 1000;
const almatyDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Almaty",
  dateStyle: "short",
});

/** The news cover today and the previous workday, so Monday includes Friday. */
export function recentThanks(thanks: Thanks[], now: string): Thanks[] {
  const day = new Date(almatyDate.format(new Date(now)));
  do day.setTime(day.getTime() - DAY);
  while (day.getUTCDay() === 0 || day.getUTCDay() === 6);
  const since = day.toISOString().slice(0, 10);
  return thanks.filter((item) => item.day >= since);
}
