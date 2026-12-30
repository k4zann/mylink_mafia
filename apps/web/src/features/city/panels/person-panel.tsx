"use client";

import { AwardIcon, CakeIcon, LocateFixedIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { City, Me, Person } from "../api";
import { Avatar } from "../avatar";
import { ThanksButton, WishButton } from "../thanks";
import { teamHref } from "./address";
import { placeOf } from "./city-view";
import { Dot } from "./look";
import { CityLink } from "./navigation";
import { Panel, useLowerSheet } from "./panel";
import { statusOf, WAITING } from "./person-row";
import { PLACES } from "./places";

const SECOND_BUTTON = "h-11 w-full gap-2 rounded-full text-base";

export function PersonPanel({
  person,
  city,
  me,
  onShow,
}: {
  person: Person;
  city: City;
  me: Me | null | undefined;
  /** Turns the camera back to the person. */
  onShow: () => void;
}) {
  const team = city.teams.find((item) => item.id === person.team_id);
  const status = statusOf(person);
  const place = placeOf(person, city);
  const best =
    city.employee_of_month?.person_id === person.id
      ? city.employee_of_month
      : null;

  return (
    <Panel
      icon={
        <Avatar person={person} className="size-16 shrink-0 rounded-full" />
      }
      title={person.name}
      subtitle={person.position}
    >
      <div className="space-y-4">
        {person.occasion && (
          <div className="space-y-3 rounded-2xl bg-[#fff1e6] p-4">
            <p className="flex items-center gap-3 text-[0.9375rem] font-medium">
              <CakeIcon className="size-5 shrink-0" aria-hidden />
              {person.occasion === "birthday"
                ? "Сегодня день рождения"
                : "Годовщина в компании"}
            </p>
            <WishButton person={person} me={me} variant="panel" />
          </div>
        )}
        {best && (
          <div className="flex gap-3 rounded-2xl bg-[#fdf3d3] p-4 text-[0.9375rem]">
            <AwardIcon className="size-5 shrink-0" aria-hidden />
            <div>
              <p className="leading-5 font-medium">
                Сотрудник месяца, {best.month}
              </p>
              <p className="mt-1 leading-5">{best.reason}</p>
            </div>
          </div>
        )}
        <ThanksButton person={person} me={me} variant="panel" />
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
          {person.team_id === null && <Fact label="Команда">{WAITING}</Fact>}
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
              SECOND_BUTTON,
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
    <Button
      variant="secondary"
      className={SECOND_BUTTON}
      onClick={() => {
        lowerSheet();
        onShow();
      }}
    >
      <LocateFixedIcon aria-hidden />
      Показать в городе
    </Button>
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
