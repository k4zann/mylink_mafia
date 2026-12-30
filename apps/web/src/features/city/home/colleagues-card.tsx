import { UsersRoundIcon } from "lucide-react";
import Link from "next/link";
import type { City, Me, Person } from "../api";
import { Avatar } from "../avatar";
import { HIDDEN_STATUS, WORK_STATUS } from "../statuses";
import { ThanksButton } from "../thanks";
import { Panel, PanelTitle } from "./parts";

/** Teams grow, and the card stays as tall as its neighbour. The team's panel lists everyone. */
const SHOWN = 4;

export function ColleaguesCard({ city, me }: { city: City; me: Me }) {
  const colleagues = city.people.filter(
    (person) =>
      person.team_id === me.person.team_id && person.id !== me.person.id,
  );
  const team = city.teams.find((team) => team.id === me.person.team_id);
  return (
    <Panel aria-labelledby="colleagues" className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <PanelTitle id="colleagues" icon={UsersRoundIcon}>
          Коллеги
        </PanelTitle>
        {colleagues.length > SHOWN && team && (
          <Link
            href={`/city?team=${team.key}`}
            aria-label={`Вся команда ${team.name}`}
            className="rounded-full bg-muted px-3 py-1.5 text-xs font-medium outline-none hover:bg-[#e1e8f2] focus-visible:ring-3 focus-visible:ring-ring"
          >
            Ещё {colleagues.length - SHOWN}
          </Link>
        )}
      </div>
      <ul className="-mx-2">
        {colleagues.slice(0, SHOWN).map((person) => (
          <li key={person.id}>
            <Colleague person={person} me={me} />
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Colleague({ person, me }: { person: Person; me: Me }) {
  const status = person.status ? WORK_STATUS[person.status] : HIDDEN_STATUS;
  return (
    <div className="flex items-center gap-1 pr-2">
      <Link
        href={`/city?person=${person.id}`}
        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2 py-1 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
      >
        <Avatar person={person} className="size-9 rounded-full" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm/tight font-medium wrap-anywhere">
            {person.name}
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <span
              className="size-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: status.color }}
              aria-hidden
            />
            {status.label}
          </span>
        </span>
      </Link>
      <ThanksButton person={person} me={me} variant="row" />
    </div>
  );
}
