import { UsersRoundIcon } from "lucide-react";
import type { City, Person, Team } from "../api";
import { Avatar } from "../avatar";
import { plural } from "../statuses";
import { Choice } from "./choice";

const SHOWN = 5;

export function TeamField({
  city,
  teamId,
  onChoose,
}: {
  city: City;
  teamId: number | null;
  onChoose: (teamId: number) => void;
}) {
  return (
    <fieldset>
      <legend className="sr-only">Команда</legend>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {city.teams.map((team) => (
          <Choice
            key={team.id}
            name="team"
            label={teamLabel(team, city.people)}
            checked={team.id === teamId}
            onChoose={() => onChoose(team.id)}
            className="rounded-3xl bg-muted px-4 py-3"
          >
            <TeamCard
              team={team}
              members={city.people.filter(
                (person) => person.team_id === team.id,
              )}
            />
          </Choice>
        ))}
      </div>
    </fieldset>
  );
}

/** All that the card shows, for a screen reader. */
function teamLabel(team: Team, people: Person[]) {
  const lead = people.find(
    (person) => person.team_id === team.id && person.is_lead,
  );
  return [
    team.name,
    team.description,
    plural(team.members, "человек", "человека", "человек"),
    lead && `Руководитель: ${lead.name}`,
  ]
    .filter(Boolean)
    .join(". ");
}

function TeamCard({ team, members }: { team: Team; members: Person[] }) {
  const lead = members.find((person) => person.is_lead);
  const faces = members
    .toSorted((a, b) => Number(b.is_lead) - Number(a.is_lead))
    .slice(0, SHOWN);
  return (
    <>
      <div className="flex min-h-8 items-center justify-between gap-2">
        <p className="min-w-0 font-semibold wrap-anywhere">{team.name}</p>
        <span className="flex shrink-0">
          {faces.map((person) => (
            <Avatar
              key={person.id}
              person={person}
              className="-ml-2 size-8 rounded-full ring-2 ring-muted first:ml-0"
            />
          ))}
        </span>
      </div>
      <p className="text-sm text-muted-foreground">{team.description}</p>
      <div className="mt-1.5 flex items-center justify-between gap-2 text-sm">
        <p className="min-w-0">
          <span className="text-muted-foreground">Руководитель: </span>
          {lead?.name ?? "пока нет"}
        </p>
        <p
          className="flex shrink-0 items-center gap-1.5 text-muted-foreground"
          title={plural(team.members, "человек", "человека", "человек")}
        >
          <UsersRoundIcon className="size-4" aria-hidden />
          <span aria-hidden>{team.members}</span>
        </p>
      </div>
    </>
  );
}
