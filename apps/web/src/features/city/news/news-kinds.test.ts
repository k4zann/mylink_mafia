import { expect, it } from "vitest";
import { newsLink } from "./news-kinds";

const teams = [{ id: 8, key: "myhunt" }];

it.each([
  ["goal", null, null, "/city?panel=goal"],
  ["purchase", null, 8, "/city?team=myhunt"],
  ["award", null, 99, undefined],
  ["newcomer", 57, 8, "/city?person=57"],
  ["employee_of_month", 21, null, "/city?person=21"],
  ["birthday", 23, 4, undefined],
  ["company", null, null, undefined],
] as const)("%s of person %s and team %s", (kind, person_id, team_id, href) => {
  expect(newsLink({ kind, person_id, team_id }, teams)?.href).toBe(href);
});
