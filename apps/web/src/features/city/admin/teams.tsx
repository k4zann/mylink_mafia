import { Menu } from "@base-ui/react/menu";
import {
  ArrowRightLeftIcon,
  ChevronDownIcon,
  CrownIcon,
  UsersRoundIcon,
} from "lucide-react";
import { useId, useRef, useState } from "react";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import {
  type City,
  cityActions,
  type Person,
  type Team,
  useCityAction,
} from "../api";
import { Avatar } from "../avatar";
import { POPOVER } from "../panels/look";
import { useWide } from "../panels/use-wide";
import { plural } from "../statuses";
import { Note, restoreFocus, Section } from "./parts";

const moveButtonId = (person: Person) => `move-${person.id}`;

export function Teams({ city, className }: { city: City; className?: string }) {
  const section = useRef<HTMLElement>(null);
  return (
    <Section
      ref={section}
      icon={UsersRoundIcon}
      title="Команды"
      className={className}
    >
      <Note>
        Уровень и вклад в общую цель остаются с человеком. Руководителей с
        короной перевести нельзя: команда останется без руководителя.
      </Note>
      <div className="mt-4 grid items-start gap-2.5 sm:grid-cols-2 lg:grid-cols-3 lg:items-stretch xl:grid-cols-4">
        {city.teams.map((team) => (
          <TeamTile
            key={team.id}
            team={team}
            teams={city.teams}
            members={city.people
              .filter((person) => person.team_id === team.id)
              .toSorted(
                (a, b) =>
                  Number(b.is_lead) - Number(a.is_lead) ||
                  a.name.localeCompare(b.name, "ru"),
              )}
            onMoved={(person) =>
              restoreFocus(
                () =>
                  document.getElementById(moveButtonId(person)) ??
                  section.current,
              )
            }
          />
        ))}
      </div>
    </Section>
  );
}

/** Open on a wide screen, folded on a small one, where eight open teams are a long way down. */
function TeamTile({
  team,
  teams,
  members,
  onMoved,
}: {
  team: Team;
  teams: Team[];
  members: Person[];
  onMoved: (person: Person) => void;
}) {
  const wide = useWide();
  const [unfolded, setUnfolded] = useState(false);
  const listId = useId();
  const open = wide || unfolded;
  const title = (
    <>
      <span className="min-w-0 flex-1 truncate">{team.name}</span>
      <span className="text-sm font-normal text-muted-foreground tabular-nums">
        <span aria-hidden>{members.length}</span>
        <span className="sr-only">
          {plural(members.length, "человек", "человека", "человек")}
        </span>
      </span>
    </>
  );

  return (
    <div className="min-w-0 rounded-2xl bg-muted">
      <h3 className="font-semibold">
        {wide ? (
          <span className="flex items-center gap-2 px-4 pt-3 pb-1">
            {title}
          </span>
        ) : (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={listId}
            onClick={() => setUnfolded(!unfolded)}
            className="flex h-13 w-full items-center gap-2 rounded-2xl px-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring"
          >
            {title}
            <ChevronDownIcon
              className={cn(
                "size-4 text-muted-foreground transition-transform motion-reduce:transition-none",
                open && "rotate-180",
              )}
              aria-hidden
            />
          </button>
        )}
      </h3>
      <ul id={listId} hidden={!open} className="px-2 pb-2">
        {members.map((person) => (
          <li key={person.id} className="flex h-12 items-center gap-2.5 pl-2">
            <Avatar person={person} className="size-8 rounded-full" />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-medium" title={person.name}>
                {person.name}
              </p>
              <p
                className="truncate text-[0.8125rem] text-muted-foreground"
                title={person.position}
              >
                {person.position}
              </p>
            </div>
            {person.is_lead ? (
              <span
                className="grid size-10 shrink-0 place-items-center text-muted-foreground"
                title="Руководитель"
              >
                <CrownIcon
                  className="size-4"
                  role="img"
                  aria-label="Руководитель"
                />
              </span>
            ) : (
              <MoveMenu
                person={person}
                teams={teams.filter(({ id }) => id !== team.id)}
                onMoved={onMoved}
              />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function MoveMenu({
  person,
  teams,
  onMoved,
}: {
  person: Person;
  teams: Team[];
  onMoved: (person: Person) => void;
}) {
  const setTeam = useCityAction(cityActions.setTeam);
  return (
    <Menu.Root>
      <Menu.Trigger
        id={moveButtonId(person)}
        aria-label={`Перевести в другую команду: ${person.name}`}
        title="Перевести в другую команду"
        className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground outline-none hover:bg-card hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring aria-expanded:bg-card aria-expanded:text-foreground"
      >
        {setTeam.isPending ? (
          <Spinner aria-label="Переводим" />
        ) : (
          <ArrowRightLeftIcon className="size-4" aria-hidden />
        )}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={4} className="isolate z-50">
          <Menu.Popup
            className={cn(
              POPOVER,
              "max-h-(--available-height) w-64 overflow-y-auto p-2 outline-none",
            )}
          >
            <Menu.Group>
              <Menu.GroupLabel className="px-3 pt-1.5 pb-1 text-sm text-muted-foreground">
                {person.name}: куда перевести
              </Menu.GroupLabel>
              {teams.map((team) => (
                <Menu.Item
                  key={team.id}
                  label={team.name}
                  disabled={setTeam.isPending}
                  onClick={() =>
                    setTeam
                      .mutateAsync({ personId: person.id, teamId: team.id })
                      .then(
                        () => onMoved(person),
                        () => {},
                      )
                  }
                  className="flex h-10 cursor-pointer items-center justify-between gap-3 rounded-xl px-3 font-medium outline-none data-disabled:opacity-50 data-highlighted:bg-muted"
                >
                  {team.name}
                  <span className="text-sm font-normal text-muted-foreground">
                    {plural(team.members, "человек", "человека", "человек")}
                  </span>
                </Menu.Item>
              ))}
            </Menu.Group>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
