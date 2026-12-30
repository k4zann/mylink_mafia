"use client";

import {
  Building2Icon,
  ClipboardListIcon,
  ClockIcon,
  type LucideIcon,
  UsersIcon,
} from "lucide-react";
import {
  type City,
  cityActions,
  type Team,
  type TeamDetails,
  useCityAction,
} from "../api";
import { Bar, MainButton } from "./look";
import { PersonRow } from "./person-row";

export function TeamNow({
  team,
  city,
  help,
}: {
  team: Team;
  city: City;
  help?: TeamDetails["help"];
}) {
  const helpTeam = useCityAction(cityActions.helpTeam);
  const members = city.people
    .filter((person) => person.team_id === team.id)
    .sort((a, b) => Number(b.is_lead) - Number(a.is_lead));

  return (
    <div className="space-y-4">
      <dl className="text-[0.9375rem]">
        <Fact icon={ClockIcon} label="Опоздания сегодня" value={team.late} />
        <Fact
          icon={ClipboardListIcon}
          label="Просроченные задачи"
          value={team.overdue}
        />
        <Fact
          icon={UsersIcon}
          label="Сейчас в офисе"
          value={`${team.in_office} из ${team.members}`}
        />
        <Fact
          icon={Building2Icon}
          label={team.level_name}
          value={
            team.level_progress < 1 ? (
              <Bar
                value={team.level_progress}
                label="До следующего уровня офиса"
                className="w-20"
              />
            ) : (
              "Высший уровень"
            )
          }
        />
      </dl>
      {help === "available" && (
        <div className="space-y-2">
          <MainButton
            pending={helpTeam.isPending}
            onClick={() => helpTeam.mutate(team.id)}
          >
            Взять одну задачу, +5 линков
          </MainButton>
          <p className="text-center text-sm text-muted-foreground">
            По 5 линков получат обе команды
          </p>
        </div>
      )}
      {help === "helped" && team.status === "red" && (
        <p className="rounded-full bg-muted px-4 py-2.5 text-center text-muted-foreground">
          Вы уже помогли сегодня
        </p>
      )}
      <ul aria-label="Участники команды" className="space-y-1">
        {members.map((person) => (
          <li key={person.id}>
            <PersonRow person={person} you={person.id === city.viewer_id} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Fact({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex min-h-11 items-center gap-3">
      <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      <dt className="flex-1">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
