import type { Person } from "../api";
import {
  SHARED_SPOTS,
  type SharedPlace,
  type Spot,
  TEAM_CELLS,
  type TeamPlace,
  teamSpot,
} from "./layout";

export type Placement = Spot & {
  /** Changes only when the person has to go somewhere else. */
  key: string;
  place: SharedPlace | TeamPlace;
  teamId: number | null;
  /** The person's own seat in the team's office, wherever they are now. */
  seat: number;
};

type Input = {
  people: Person[];
  /** Team keys by id. */
  teamKeys: Map<number, string>;
  celebration: boolean;
  viewerId: number | null;
  /** Where people are now. They keep their seats while the place is the same. */
  previous?: Map<number, Placement>;
};

const GUESTS = new Set(["working", "meeting", "on_break", "away"]);

/** Where a person should be, or null when nobody should see them. */
function placeOf(
  { id, status, team_id }: Person,
  { celebration, viewerId }: Input,
): SharedPlace | TeamPlace | null {
  const isViewer = id === viewerId;
  if (status === "off_work" || (status === null && !isViewer)) return null;
  if (celebration && (isViewer || GUESTS.has(status ?? "")))
    return "celebration";
  // Somebody new waits in the square until an admin gives them a team.
  if (team_id === null && status !== "vacation") return "square";
  switch (status) {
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

const isInOffice = (place: SharedPlace | TeamPlace): place is TeamPlace =>
  place === "desk" || place === "meeting";

/** Gives every member a number in their team. Nobody moves when others join. */
function numberMembers(people: Person[], previous: Input["previous"]) {
  const seats = new Map<number, number>();
  const taken = new Set<string>();
  for (const { id, team_id } of people) {
    const before = previous?.get(id);
    if (!before || before.teamId !== team_id) continue;
    seats.set(id, before.seat);
    taken.add(`${team_id} ${before.seat}`);
  }
  for (const { id, team_id } of people) {
    if (seats.has(id)) continue;
    let seat = 0;
    while (taken.has(`${team_id} ${seat}`)) seat++;
    seats.set(id, seat);
    taken.add(`${team_id} ${seat}`);
  }
  return seats;
}

/** Gives everybody visible a place of their own. */
export function placePeople(input: Input): Map<number, Placement> {
  const { teamKeys, previous } = input;
  const people = [...input.people].sort((a, b) => a.id - b.id);
  const seats = numberMembers(people, previous);
  const result = new Map<number, Placement>();
  const taken = new Set<string>();
  const waiting: { person: Person; place: SharedPlace; seat: number }[] = [];

  for (const person of people) {
    const place = placeOf(person, input);
    if (!place) continue;
    const { id, team_id: teamId } = person;
    const seat = seats.get(id) ?? 0;
    if (isInOffice(place)) {
      const team = teamKeys.get(teamId ?? 0) ?? "";
      if (!(team in TEAM_CELLS)) continue;
      const key = `${team} ${place} ${seat}`;
      const spot = teamSpot(team, place, seat);
      result.set(id, { ...spot, key, place, teamId, seat });
      continue;
    }
    const before = previous?.get(id);
    if (before?.place === place) {
      result.set(id, { ...before, teamId, seat });
      taken.add(before.key);
    } else {
      waiting.push({ person, place, seat });
    }
  }

  for (const { person, place, seat } of waiting) {
    const spots = SHARED_SPOTS[place];
    let free = 0;
    while (free < spots.length && taken.has(`${place} ${free}`)) free++;
    const key = `${place} ${free}`;
    taken.add(key);
    // A full place is not expected; latecomers then stand close to somebody.
    const spot = spots[free % spots.length];
    result.set(person.id, {
      ...spot,
      key,
      place,
      teamId: person.team_id,
      seat,
    });
  }
  return result;
}
