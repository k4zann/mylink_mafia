import { UserRoundPlusIcon } from "lucide-react";
import { useRef, useState } from "react";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import { cityActions, type Person, type Team, useCityAction } from "../api";
import { Avatar } from "../avatar";
import { plural } from "../statuses";
import { ActionButton, Note, restoreFocus, Section } from "./parts";

export function Waiting({
  people,
  teams,
  wide,
}: {
  people: Person[];
  teams: Team[];
  /** Takes the whole row, with two people side by side. */
  wide: boolean;
}) {
  const section = useRef<HTMLElement>(null);
  return (
    <Section
      ref={section}
      icon={UserRoundPlusIcon}
      title="Ждут команду"
      count={people.length}
      className={wide ? "lg:col-span-2" : undefined}
    >
      {people.length === 0 ? (
        <Note>Сейчас никто не ждёт: у всех есть команда.</Note>
      ) : (
        <ul
          className={cn("mt-3 grid gap-x-10 gap-y-1", wide && "lg:grid-cols-2")}
        >
          {people.map((person) => (
            <WaitingRow
              key={person.id}
              person={person}
              teams={teams}
              onAdded={() => restoreFocus(() => section.current)}
            />
          ))}
        </ul>
      )}
    </Section>
  );
}

function WaitingRow({
  person,
  teams,
  onAdded,
}: {
  person: Person;
  teams: Team[];
  onAdded: () => void;
}) {
  const [teamId, setTeamId] = useState("");
  const setTeam = useCityAction(cityActions.setTeam);

  return (
    <li>
      <form
        className="flex flex-wrap items-center gap-x-3 gap-y-2.5 py-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!teamId || setTeam.isPending) return;
          setTeam
            .mutateAsync({ personId: person.id, teamId: Number(teamId) })
            // The message about a failure is already on the screen.
            .then(onAdded, () => {});
        }}
      >
        <div className="flex min-w-0 flex-[1_1_11rem] items-center gap-3">
          <Avatar person={person} className="size-11 rounded-full" />
          <div className="min-w-0">
            <p className="leading-snug font-medium wrap-anywhere">
              {person.name}
            </p>
            <p className="text-sm leading-snug text-muted-foreground">
              {person.position}
            </p>
          </div>
        </div>
        <div className="flex flex-[1_1_17.5rem] items-center gap-2">
          <NativeSelect
            aria-label={`Команда для: ${person.name}`}
            value={teamId}
            disabled={setTeam.isPending}
            onChange={(event) => setTeamId(event.target.value)}
            className="min-w-0 flex-1 *:[select]:h-11 *:[select]:truncate *:[select]:rounded-full *:[select]:pl-4 *:[select]:text-base md:*:[select]:text-[0.9375rem]"
          >
            <NativeSelectOption value="" disabled>
              Команда
            </NativeSelectOption>
            {teams.map((team) => (
              <NativeSelectOption key={team.id} value={team.id}>
                {team.name},{" "}
                {plural(team.members, "человек", "человека", "человек")}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <ActionButton
            type="submit"
            pending={setTeam.isPending}
            disabled={!teamId}
            aria-label={`Добавить в команду: ${person.name}`}
          >
            Добавить
          </ActionButton>
        </div>
      </form>
    </li>
  );
}
