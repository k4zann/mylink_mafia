"use client";

import { LocateFixedIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { City, Person } from "../api";
import { Avatar } from "../avatar";
import { teamHref } from "./address";
import { placeOf } from "./city-view";
import { Dot, MainButton } from "./look";
import { CityLink } from "./navigation";
import { Panel, useLowerSheet } from "./panel";
import { statusOf } from "./person-row";
import { PLACES } from "./places";

export function PersonPanel({
  person,
  city,
  onShow,
}: {
  person: Person;
  city: City;
  /** Turns the camera back to the person. */
  onShow: () => void;
}) {
  const team = city.teams.find((item) => item.id === person.team_id);
  const status = statusOf(person);
  const place = placeOf(person, city);

  return (
    <Panel
      icon={
        <Avatar person={person} className="size-16 shrink-0 rounded-full" />
      }
      title={person.name}
      subtitle={
        <>
          <p>
            {person.position}
            {person.is_lead && ", руководитель команды"}
          </p>
          {team && (
            <CityLink
              href={teamHref(team.key)}
              className="rounded-sm font-medium text-[#0069c2] underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
            >
              Команда {team.name}
            </CityLink>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <p className="flex items-center gap-2 text-[0.9375rem]">
          <span className="flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 font-medium">
            <Dot color={status.color} />
            {status.label}
          </span>
          {place && (
            <span className="text-muted-foreground">
              {place === "office"
                ? person.status === "meeting"
                  ? "В переговорной"
                  : "На рабочем месте"
                : PLACES[place].name}
            </span>
          )}
        </p>
        <dl className="flex gap-6 rounded-2xl bg-muted p-4">
          <Stat label="Уровень" value={person.level} />
          <Stat label="Награды" value={person.award_count} />
          {person.last_award && (
            <Stat label="Последняя" value={person.last_award} />
          )}
        </dl>
        {place ? (
          <ShowInCity onShow={onShow} />
        ) : (
          <p className="text-sm text-muted-foreground">
            {person.status
              ? "Сейчас этого человека нет в городе."
              : "Этот человек решил не показывать свой статус и место в городе."}
          </p>
        )}
        {person.id === city.viewer_id && (
          <CityLink
            href="/city/growth"
            className={cn(
              buttonVariants({ variant: "secondary" }),
              "h-11 w-full rounded-full text-base",
            )}
          >
            Мой персонаж
          </CityLink>
        )}
      </div>
    </Panel>
  );
}

function ShowInCity({ onShow }: { onShow: () => void }) {
  const lowerSheet = useLowerSheet();
  return (
    <MainButton
      onClick={() => {
        lowerSheet();
        onShow();
      }}
    >
      <LocateFixedIcon aria-hidden />
      Показать в городе
    </MainButton>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-[0.9375rem] font-semibold">{value}</dd>
    </div>
  );
}
