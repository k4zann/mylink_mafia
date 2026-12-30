import { plural } from "../statuses";

/** "40 секунд", or whole minutes when it is longer. */
export const readingTime = (seconds: number) =>
  seconds < 60
    ? plural(seconds, "секунду", "секунды", "секунд")
    : plural(Math.round(seconds / 60), "минуту", "минуты", "минут");
