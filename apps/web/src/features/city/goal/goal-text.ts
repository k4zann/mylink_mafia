import type { CompanyGoal } from "../api";
import { plural } from "../statuses";

const number = new Intl.NumberFormat("ru");
const day = new Intl.DateTimeFormat("ru", {
  timeZone: "Asia/Almaty",
  day: "numeric",
  month: "long",
});

/** "4 792 из 4 800" */
export const goalProgress = ({
  links,
  target,
}: Pick<CompanyGoal, "links" | "target">) =>
  `${number.format(links)} из ${number.format(target)}`;

/** The filled part of the bar. Until the goal is reached, the bar never looks full. */
export const goalShare = ({
  links,
  target,
  state,
}: Pick<CompanyGoal, "links" | "target" | "state">) =>
  state === "active" ? Math.min(links / target, 0.98) : 1;

export const workdaysText = (days: number) =>
  `При обычном темпе ещё ${plural(days, "рабочий день", "рабочих дня", "рабочих дней")}`;

/** "30 декабря" in Almaty. */
export const givenDay = (moment: string) => day.format(new Date(moment));
