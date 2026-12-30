import type { Team, WorkStatus } from "./api";

export const WORK_STATUS: Record<WorkStatus, { label: string; color: string }> =
  {
    working: { label: "Работает", color: "#1fa15a" },
    meeting: { label: "На встрече", color: "#7a5bd0" },
    on_break: { label: "Перерыв", color: "#e09a1a" },
    away: { label: "Вне офиса", color: "#2f9bd8" },
    remote: { label: "Удалённо", color: "#4c6fd1" },
    vacation: { label: "В отпуске", color: "#e0654a" },
    off_work: { label: "Не на работе", color: "#8a94a6" },
  };

export const HIDDEN_STATUS = { label: "Статус скрыт", color: "#8a94a6" };

export const TEAM_STATUS: Record<
  Team["status"],
  { label: string; color: string }
> = {
  green: { label: "Всё в порядке", color: "#1fa15a" },
  yellow: { label: "Есть вопросы", color: "#f0a11c" },
  red: { label: "Нужна помощь", color: "#e5432d" },
};

const plurals = new Intl.PluralRules("ru");

/** `plural(2, "задача", "задачи", "задач")` is "2 задачи". */
export function plural(count: number, one: string, few: string, many: string) {
  const form = plurals.select(count);
  return `${count} ${form === "one" ? one : form === "few" ? few : many}`;
}

/** Why the building is not green. Late arrivals are named first when both set the colour. */
export function teamReason(team: Team): string | null {
  const late =
    team.late > 0
      ? plural(team.late, "опоздание", "опоздания", "опозданий")
      : null;
  const overdue =
    team.overdue > 0
      ? plural(
          team.overdue,
          "просроченная задача",
          "просроченные задачи",
          "просроченных задач",
        )
      : null;
  if (team.status === "red" && team.late < 2) return overdue;
  return late ?? overdue;
}
