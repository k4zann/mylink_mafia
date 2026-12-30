import { describe, expect, it } from "vitest";
import type { Team } from "./api";
import { teamReason } from "./statuses";

const team = (status: Team["status"], late: number, overdue: number) =>
  ({ status, late, overdue }) as Team;

describe("teamReason", () => {
  it.each([
    ["green", 0, 0, null],
    ["yellow", 0, 1, "1 просроченная задача"],
    ["yellow", 1, 2, "1 опоздание"],
    ["red", 2, 1, "2 опоздания"],
    ["red", 1, 5, "5 просроченных задач"],
  ] as const)(
    "%s with %i late and %i overdue",
    (status, late, overdue, text) => {
      expect(teamReason(team(status, late, overdue))).toBe(text);
    },
  );
});
