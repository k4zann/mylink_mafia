import { UsersRoundIcon } from "lucide-react";
import Link from "next/link";
import type { City, Me, Person } from "../api";
import { Avatar } from "../avatar";
import { HIDDEN_STATUS, WORK_STATUS } from "../statuses";
import { Panel, PanelTitle } from "./parts";

export function ColleaguesCard({ city, me }: { city: City; me: Me }) {
  const colleagues = city.people.filter(
    (person) =>
      person.team_id === me.person.team_id && person.id !== me.person.id,
  );
  return (
    <Panel aria-labelledby="colleagues" className="flex flex-col gap-2.5">
      <PanelTitle id="colleagues" icon={UsersRoundIcon}>
        Коллеги
      </PanelTitle>
      <ul className="-mx-2">
        {colleagues.map((person) => (
          <li key={person.id}>
            <Colleague person={person} />
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function Colleague({ person }: { person: Person }) {
  const status = person.status ? WORK_STATUS[person.status] : HIDDEN_STATUS;
  return (
    <Link
      href={`/city?person=${person.id}`}
      className="flex items-center gap-2.5 rounded-xl px-2 py-1 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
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
  );
}
