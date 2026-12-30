import type { QuestKey } from "../api";
import type { PlaceKey } from "../scene";

/** The open panel lives in the address of /city, so links and Back work. */
export type TeamTab = "now" | "goals" | "shop";
export type RankingTab = "score" | "growth";
export type CityPanel =
  | { kind: "team"; key: string; tab: TeamTab }
  | { kind: "person"; id: number }
  | { kind: "place"; place: PlaceKey }
  | { kind: "quest"; quest: QuestKey }
  | { kind: "ranking"; tab: RankingTab };

const TEAM_TABS: readonly string[] = ["now", "goals", "shop"];
const QUESTS: readonly string[] = ["coffee", "question", "role"];
const PLACES: readonly string[] = [
  "square",
  "cafe",
  "park",
  "homes",
  "lake",
  "parking",
  "new_district",
];

/** Null shows the whole city. So does an address that makes no sense. */
export function readPanel(query: {
  get: (name: string) => string | null;
}): CityPanel | null {
  const team = query.get("team");
  if (team) {
    const tab = query.get("tab") ?? "";
    return {
      kind: "team",
      key: team,
      tab: TEAM_TABS.includes(tab) ? (tab as TeamTab) : "now",
    };
  }
  const person = Number(query.get("person"));
  if (Number.isInteger(person) && person > 0)
    return { kind: "person", id: person };
  const place = query.get("place") ?? "";
  if (PLACES.includes(place))
    return { kind: "place", place: place as PlaceKey };
  const quest = query.get("quest") ?? "";
  if (QUESTS.includes(quest))
    return { kind: "quest", quest: quest as QuestKey };
  if (query.get("view") !== "ranking") return null;
  return {
    kind: "ranking",
    tab: query.get("tab") === "growth" ? "growth" : "score",
  };
}

export function teamHref(key: string, tab: TeamTab = "now") {
  const query = new URLSearchParams({ team: key });
  if (tab !== "now") query.set("tab", tab);
  return `/city?${query}`;
}

export const rankingHref = (tab: RankingTab) =>
  tab === "growth" ? "/city?view=ranking&tab=growth" : "/city?view=ranking";
export const personHref = (id: number) => `/city?person=${id}`;
export const placeHref = (place: PlaceKey) => `/city?place=${place}`;
export const questHref = (quest: QuestKey) => `/city?quest=${quest}`;
