"use client";

import { LocateFixedIcon } from "lucide-react";
import type { ReactNode } from "react";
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
      subtitle={person.position}
    >
      <div className="space-y-4">
        <dl className="divide-y rounded-2xl bg-muted px-4 text-[0.9375rem]">
          {team && (
            <Fact label={person.is_lead ? "Руководит командой" : "Команда"}>
              <CityLink
                href={teamHref(team.key)}
                className="rounded-sm text-[#0069c2] underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
              >
                {team.name}
              </CityLink>
            </Fact>
          )}
          <Fact label="Сейчас">
            <span className="flex items-center justify-end gap-2">
              <Dot color={status.color} />
              {status.label}
            </span>
          </Fact>
          {place && (
            <Fact label="Где">
              {place === "office"
                ? person.status === "meeting"
                  ? "В переговорной"
                  : "На рабочем месте"
                : PLACES[place].name}
            </Fact>
          )}
          <Fact label="Уровень">{person.level}</Fact>
          <Fact label="Награды">{person.award_count}</Fact>
          {person.last_award && (
            <Fact label="Последняя награда">{person.last_award}</Fact>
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

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4 py-2">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium">{children}</dd>
    </div>
  );
}
