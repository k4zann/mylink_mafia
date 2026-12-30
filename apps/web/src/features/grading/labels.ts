import type { Task } from "./queries";

export const TYPES: Record<Task["type"], string> = {
  learning: "Обучение",
  practice: "Практика",
};

export const SIZES: Record<Task["size"], string> = {
  small: "Малая · 5 линков",
  medium: "Средняя · 10 линков",
  large: "Большая · 20 линков",
};

export const STATUSES: Record<Task["status"], string> = {
  open: "В работе",
  submitted: "На проверке",
  approved: "Принята",
};

/** What a confirmed grade pays the person, and the same to their team. */
export const GRADE_LINKS = 50;
