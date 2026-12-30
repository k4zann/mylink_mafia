"use client";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { City, Me } from "../api";
import type { PlaceKey } from "../scene/types";
import { questHref } from "./address";
import { placeOf } from "./city-view";
import { Bar, RoundIcon } from "./look";
import { CityLink } from "./navigation";
import { Panel } from "./panel";
import { PersonRow } from "./person-row";
import { PLACES } from "./places";

export function PlacePanel({
  place,
  city,
  me,
}: {
  place: PlaceKey;
  city: City;
  me: Me | null | undefined;
}) {
  const { name, about, icon } = PLACES[place];
  const people = city.people.filter(
    (person) => placeOf(person, city) === place,
  );
  const teamNames = new Map(city.teams.map((team) => [team.id, team.name]));
  const quest = me?.quests.find(
    (item) => item.place === place && item.answer === null,
  );

  return (
    <Panel
      icon={<RoundIcon icon={icon} className="bg-primary" />}
      title={name}
      subtitle={
        people.length > 0 ? `Сейчас здесь: ${people.length}` : undefined
      }
    >
      <div className="space-y-4">
        <p className="text-[0.9375rem] leading-5">{about}</p>
        {quest && (
          <CityLink
            href={questHref(quest.key)}
            className={cn(
              buttonVariants({ variant: "brand" }),
              "h-11 w-full rounded-full text-base font-bold text-white",
            )}
          >
            Задание: {quest.title}
          </CityLink>
        )}
        {place === "new_district" ? (
          <div className="space-y-2.5 rounded-2xl bg-muted p-4">
            <p className="flex justify-between gap-3 text-[0.9375rem] font-semibold">
              Людей в компании
              <span className="tabular-nums">
                {city.residents} из {city.residents_goal}
              </span>
            </p>
            <Bar
              value={city.residents / city.residents_goal}
              label="Людей в компании"
            />
          </div>
        ) : (
          place !== "parking" &&
          people.length === 0 && (
            <p className="text-muted-foreground">Сейчас здесь никого нет.</p>
          )
        )}
        {people.length > 0 && (
          <ul aria-label="Кто здесь" className="space-y-1">
            {people.map((person) => (
              <li key={person.id}>
                <PersonRow
                  person={person}
                  subtitle={teamNames.get(person.team_id)}
                  you={person.id === city.viewer_id}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}
