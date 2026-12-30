import type { Person } from "../api";
import {
  SHARED_SPOTS,
  type SharedPlace,
  type Spot,
  TEAM_CELLS,
  type TeamPlace,
  teamSpot,
  teamSpots,
} from "./layout";
import type { CitySceneProps } from "./types";

export type Placement = Spot & {
  /** Changes only when the person has to go somewhere else. */
  key: string;
  place: SharedPlace | TeamPlace;
  /** Its number among the seats of the place. */
  seat: number;
};

type Input = {
  people: Person[];
  /** Team keys by id. */
  teamKeys: Map<number, string>;
  visits: CitySceneProps["visits"];
  celebration: boolean;
  viewerId: number | null;
  /** Where people are now. They keep their seats while the place is the same. */
  previous?: Map<number, Placement>;
};

const GUESTS = new Set(["working", "meeting", "on_break", "away"]);

/** Where a person should be, or null when nobody should see them. */
function placeOf(
  person: Person,
  { visits, celebration, viewerId }: Input,
): SharedPlace | TeamPlace | null {
  const isViewer = person.id === viewerId;
  if (person.status === "off_work") return null;
  if (person.status === null && !isViewer) return null;
  if (celebration && (isViewer || GUESTS.has(person.status ?? "")))
    return "celebration";
  const visit = visits?.[person.id];
  if (visit) return visit === "team" ? "doorstep" : visit;
  switch (person.status) {
    case "working":
      return "desk";
    case "meeting":
      return "meeting";
    case "on_break":
      return "cafe";
    case "remote":
      return "homes";
    case "vacation":
      return "lake";
    default:
      return "park";
  }
}

const isShared = (place: SharedPlace | TeamPlace): place is SharedPlace =>
  place in SHARED_SPOTS;

/** Gives everybody visible a place of their own. */
export function placePeople(input: Input): Map<number, Placement> {
  const { people, teamKeys, previous } = input;
  const result = new Map<number, Placement>();
  const taken = new Set<string>();
  const waiting: { id: number; place: Placement["place"]; team: string }[] = [];
  const membersSeen = new Map<number, number>();

  for (const person of [...people].sort((a, b) => a.id - b.id)) {
    const seat = membersSeen.get(person.team_id) ?? 0;
    membersSeen.set(person.team_id, seat + 1);
    const place = placeOf(person, input);
    if (!place) continue;
    const team = isShared(place) ? "" : (teamKeys.get(person.team_id) ?? "");
    if (!isShared(place) && !(team in TEAM_CELLS)) continue;
    // Inside, every member has a seat of their own. Elsewhere they take a free one.
    if (place === "desk" || place === "meeting") {
      const key = `${team} ${place} ${seat}`;
      result.set(person.id, {
        ...teamSpot(team, place, seat),
        key,
        place,
        seat,
      });
      continue;
    }
    const before = previous?.get(person.id);
    if (before?.place === place && before.key.startsWith(team)) {
      result.set(person.id, before);
      taken.add(before.key);
    } else {
      waiting.push({ id: person.id, place, team });
    }
  }

  for (const { id, place, team } of waiting) {
    const spots = isShared(place)
      ? SHARED_SPOTS[place]
      : teamSpots(team, place);
    const name = `${team} ${place}`.trim();
    let seat = 0;
    while (seat < spots.length && taken.has(`${name} ${seat}`)) seat++;
    const key = `${name} ${seat}`;
    taken.add(key);
    // A full place is not expected; latecomers then stand close to somebody.
    const spot = spots[seat % spots.length];
    result.set(id, { ...spot, key, place, seat });
  }
  return result;
}
