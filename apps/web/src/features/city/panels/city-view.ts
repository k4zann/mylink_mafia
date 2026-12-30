import type { City, Me, Person, Team } from "../api";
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
): Record<number, TeamLabel> {
  return Object.fromEntries(
    teams.map((team) => {
      const own = team.id === ownTeamId;
      const label: TeamLabel = {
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

/** A cake or a cup above the building of everyone who has a day to celebrate. */
export const occasionMarkers = (people: Person[]): SceneMarker[] =>
  people.flatMap(({ id, name, team_id, occasion }) =>
    occasion && team_id !== null
      ? [
          {
            key: String(id),
            icon: occasion,
            teamId: team_id,
            label: `${OCCASIONS[occasion]}: ${name}`,
          },
        ]
      : [],
  );

export const OCCASIONS: Record<NonNullable<Person["occasion"]>, string> = {
  birthday: "День рождения",
  anniversary: "Годовщина в компании",
};

/** The real thing the person saves links for. */
export const goalOf = (me: Me) =>
  me.rewards.find((reward) => reward.key === me.goal);

/** People whom an admin has not put into a team yet. */
export const waitingPeople = (people: Person[]) =>
  people.filter((person) => person.team_id === null);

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
  // New people wait for their team in the square.
  if (person.team_id === null) return "square";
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
): SceneFocus | null {
  switch (panel?.kind) {
    case "team": {
      const team = city.teams.find((item) => item.key === panel.key);
      return team ? { kind: "team", teamId: team.id } : null;
    }
    case "person": {
      const person = city.people.find((item) => item.id === panel.id);
      if (!person) return null;
      if (placeOf(person, city)) return { kind: "person", personId: person.id };
      return person.team_id === null
        ? null
        : { kind: "team", teamId: person.team_id };
    }
    case "place":
      return { kind: "place", place: panel.place };
    default:
      return null;
  }
}
