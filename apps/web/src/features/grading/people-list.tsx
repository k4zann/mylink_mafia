"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { GradingQuery } from "./grading-query";
import { Panel, READY_BADGE, WAITING_BADGE } from "./look";
import { peopleQuery, type Summary } from "./queries";

export function PeopleList() {
  return (
    <GradingQuery query={useQuery(peopleQuery)}>
      {(people) =>
        people.length === 0 ? (
          <Panel className="py-12 text-center text-balance sm:py-12">
            <h2 className="text-lg font-semibold">Пока никого нет</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Здесь появятся люди из ваших команд, у должности которых есть
              грейды.
            </p>
          </Panel>
        ) : (
          <Panel className="p-2 sm:p-2">
            <ul>
              {/* Those who wait for a decision come first. */}
              {people
                .toSorted((a, b) => attention(b) - attention(a))
                .map((person) => (
                  <li key={person.user.id}>
                    <PersonRow person={person} />
                  </li>
                ))}
            </ul>
          </Panel>
        )
      }
    </GradingQuery>
  );
}

function attention(person: Summary): number {
  return person.waiting + (person.ready ? 1 : 0);
}

function PersonRow({ person }: { person: Summary }) {
  return (
    <Link
      href={`/growth/team/${person.user.id}`}
      className="flex items-center gap-3 rounded-2xl p-3 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="font-medium wrap-anywhere">{person.user.name}</span>
        <span className="text-sm text-muted-foreground">
          {person.user.position} · {person.user.team}
        </span>
        <span className="text-sm">
          {person.grade.name}
          {person.next_grade &&
            ` → ${person.next_grade.name}: ${person.required_done} из ${person.required_total}`}
        </span>
        <span className="flex flex-wrap gap-2 empty:hidden">
          {person.waiting > 0 && (
            <span className={WAITING_BADGE}>На проверке: {person.waiting}</span>
          )}
          {person.ready && (
            <span className={READY_BADGE}>Готов к следующему грейду</span>
          )}
        </span>
      </span>
      <ChevronRightIcon className="size-4 text-muted-foreground" aria-hidden />
    </Link>
  );
}
