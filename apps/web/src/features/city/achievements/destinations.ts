import type { Award, City } from "../api";

/** Where an award's effect can be seen. */
export function awardHref(
  award: Pick<Award, "key" | "level" | "team_id">,
  teams: Pick<City["teams"][number], "id" | "key">[],
): string {
  if (award.level === "personal") return "/city/growth?tab=wardrobe";
  if (award.level === "team") {
    const team = teams.find(({ id }) => id === award.team_id);
    return team ? `/city?team=${team.key}` : "/city";
  }
  return award.key === "fifty_people"
    ? "/city?place=new_district"
    : "/city?place=square";
}
