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

const almatyDay = new Intl.DateTimeFormat("ru", {
  timeZone: "Asia/Almaty",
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

/** "30 декабря", from a date or from a moment in Almaty. */
export const formatDay = (value: string) =>
  (value.includes("T") ? almatyDay : day).format(new Date(value));

const hour = new Intl.DateTimeFormat("en", {
  timeZone: "Asia/Almaty",
  hour: "numeric",
  hourCycle: "h23",
});

export function greeting(moment: string): string {
  const now = Number(hour.format(new Date(moment)));
  if (now < 5) return "Доброй ночи";
  if (now < 12) return "Доброе утро";
  return now < 18 ? "Добрый день" : "Добрый вечер";
}

/** "40 секунд", or whole minutes when it is longer. */
export const readingTime = (seconds: number) =>
  seconds < 60
    ? plural(seconds, "секунду", "секунды", "секунд")
    : plural(Math.round(seconds / 60), "минуту", "минуты", "минут");

/** When a task has to be finished, or by how long it is late. */
export function dueText(task: Pick<Task, "due" | "overdue_days">): string {
  return task.overdue_days > 0
    ? `Просрочено на ${plural(task.overdue_days, "день", "дня", "дней")}`
    : `До ${day.format(new Date(task.due))}`;
}
