import { describe, expect, it } from "vitest";
import { awardHref } from "./destinations";

describe("awardHref", () => {
  const teams = [
    { id: 3, key: "security" },
    { id: 4, key: "myteam" },
  ];

  it.each([
    ["record_year", "company", null, "/city?place=square"],
    ["fifty_people", "company", null, "/city?place=new_district"],
    ["best_idea", "team", 3, "/city?team=security"],
    ["best_idea", "team", 99, "/city"],
    ["year_together", "personal", null, "/city/growth?tab=wardrobe"],
  ] as const)("%s", (key, level, team_id, href) => {
    expect(awardHref({ key, level, team_id }, teams)).toBe(href);
  });
});
