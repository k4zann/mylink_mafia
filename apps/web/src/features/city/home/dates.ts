import type { Task } from "../api";
import { plural } from "../statuses";

const time = new Intl.DateTimeFormat("ru", {
  timeZone: "Asia/Almaty",
  hour: "2-digit",
  minute: "2-digit",
});

const today = new Intl.DateTimeFormat("ru", {
  timeZone: "Asia/Almaty",
  weekday: "long",
  day: "numeric",
  month: "long",
});

// A due date has no time, so it is read and written in the same zone.
const day = new Intl.DateTimeFormat("ru", {
  timeZone: "UTC",
  day: "numeric",
  month: "long",
});

/** "10:00" in Almaty. */
export const formatTime = (moment: string) => time.format(new Date(moment));

/** "Среда, 30 декабря" in Almaty. */
export function formatToday(moment: string): string {
  const text = today.format(new Date(moment));
  return text[0].toUpperCase() + text.slice(1);
}

/** "30 декабря, среда" in Almaty. */
export const formatDay = (moment: string) =>
  today.format(new Date(moment)).split(", ").reverse().join(", ");

/** "8:54": the hour without a leading zero, as a terminal prints it. */
export const formatClock = (moment: string) =>
  formatTime(moment).replace(/^0/, "");

/** When a task has to be finished, or by how long it is late. */
export function dueText(task: Pick<Task, "due" | "overdue_days">): string {
  return task.overdue_days > 0
    ? `Просрочено на ${plural(task.overdue_days, "день", "дня", "дней")}`
    : `До ${day.format(new Date(task.due))}`;
}
