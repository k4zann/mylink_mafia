import type { City, Me, Person, Quest, QuestKey, Team } from "../api";
import type {
  PlaceKey,
  SceneFocus,
  SceneMarker,
  TeamLabel,
} from "../scene/types";
import { plural, TEAM_STATUS, teamReason } from "../statuses";
import type { CityPanel } from "./address";

/** What the scene and the panels show, worked out from the API's answers. */

export const linksText = (amount: number) =>
  plural(amount, "линк", "линка", "линков");

export function teamLabels(
  teams: Team[],
  ownTeamId: number | null,
  ranking: boolean,
): Record<number, TeamLabel> {
  return Object.fromEntries(
    teams.map((team) => {
      const own = team.id === ownTeamId;
      const label: TeamLabel = ranking
        ? { title: `${team.place} ${team.name}`, note: String(team.score) }
        : {
            title: team.name,
            note:
              own && team.ready_links > 0
                ? `Забрать ${linksText(team.ready_links)}`
                : (teamReason(team) ?? undefined),
            color: TEAM_STATUS[team.status].color,
          };
      return [
        team.id,
        own ? { ...label, own, overline: "Ваша команда" } : label,
      ];
    }),
  );
}

export const byPlace = (teams: Team[]) =>
  teams.toSorted((a, b) => a.place - b.place || a.id - b.id);

export const byGrowth = (teams: Team[]) =>
  teams.toSorted((a, b) => b.growth - a.growth || a.place - b.place);

/** Teams that grew equally share a place, as they do in the ranking by score. */
export const growthPlace = (team: Team, teams: Team[]) =>
  1 + teams.filter((other) => other.growth > team.growth).length;

export const leaders = (teams: Team[]) =>
  byPlace(teams)
    .slice(0, 3)
    .map(({ name, score }) => ({ name, score }));

/** "4 место, до 3-го ещё 4 балла" */
export function placeText(team: Team, teams: Team[]): string {
  const next = byPlace(teams).findLast((other) => other.place < team.place);
  if (!next) return `${team.place} место, впереди никого`;
  const gap = plural(next.score - team.score, "балл", "балла", "баллов");
  return `${team.place} место, до ${next.place}-го ещё ${gap}`;
}

export const signed = (value: number) =>
  value > 0 ? `+${value}` : value < 0 ? `−${-value}` : "0";

const MARKER_ICONS: Record<QuestKey, SceneMarker["icon"]> = {
  coffee: "coffee",
  question: "question",
  role: "role",
};

export const questMarkers = (quests: Quest[]): SceneMarker[] =>
  quests
    .filter((quest) => quest.answer === null)
    .map((quest) => ({
      key: quest.key,
      icon: MARKER_ICONS[quest.key],
      place: quest.place,
      label: quest.title,
    }));

/** The next quest to do after this one, in the order of the list. */
export function nextQuest(quests: Quest[], current: QuestKey) {
  const from = quests.findIndex((quest) => quest.key === current) + 1;
  return [...quests.slice(from), ...quests.slice(0, from)].find(
    (quest) => quest.answer === null,
  );
}

const PARTY_GUESTS: readonly Person["status"][] = [
  "working",
  "meeting",
  "on_break",
  "away",
];

/**
 * Where the scene puts a person. Null for people who have no character in the city:
 * off work, or hiding their status.
 */
export function placeOf(
  person: Person,
  { celebration, viewer_id }: Pick<City, "celebration" | "viewer_id">,
): PlaceKey | "office" | null {
  if (!person.status || person.status === "off_work") return null;
  if (
    celebration &&
    (person.id === viewer_id || PARTY_GUESTS.includes(person.status))
  )
    return "square";
  switch (person.status) {
    case "working":
    case "meeting":
      return "office";
    case "on_break":
      return "cafe";
    case "away":
      return "park";
    case "remote":
      return "homes";
    case "vacation":
      return "lake";
  }
}

/** What the camera looks at for the open panel. Null is the whole city. */
export function panelFocus(
  panel: CityPanel | null,
  city: City,
  me: Me | null | undefined,
): SceneFocus | null {
  switch (panel?.kind) {
    case "team": {
      const team = city.teams.find((item) => item.key === panel.key);
      return team ? { kind: "team", teamId: team.id } : null;
    }
    case "person": {
      const person = city.people.find((item) => item.id === panel.id);
      if (!person) return null;
      return placeOf(person, city)
        ? { kind: "person", personId: person.id }
        : { kind: "team", teamId: person.team_id };
    }
    case "place":
      return { kind: "place", place: panel.place };
    case "quest": {
      const quest = me?.quests.find((item) => item.key === panel.quest);
      if (!quest || !me) return null;
      return quest.place === "team"
        ? { kind: "team", teamId: me.person.team_id }
        : { kind: "place", place: quest.place };
    }
    default:
      return null;
  }
}
