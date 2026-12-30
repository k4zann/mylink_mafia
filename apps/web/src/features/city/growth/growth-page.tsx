"use client";

import { ArrowUpRightIcon } from "lucide-react";
import Link from "next/link";
import { type City, type Me, useCity, useMe } from "../api";
import { Invitation } from "../character/invitation";
import { CityHeader } from "../city-header";
import { CardSkeleton, GreyPage, LoadError } from "../home/parts";
import { CharacterCard } from "./character-card";

export function GrowthPage() {
  return (
    <GreyPage>
      <CityHeader />
      <main className="mx-auto w-full max-w-300 px-3 pt-2 pb-12 sm:px-6 lg:pt-4">
        <h1 className="sr-only">Мой рост</h1>
        <Content />
      </main>
    </GreyPage>
  );
}

const COLUMNS =
  "grid items-start gap-3 md:gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]";

function Content() {
  const city = useCity();
  const me = useMe();

  if (city.data && me.data !== undefined)
    return me.data ? (
      <Growth city={city.data} me={me.data} />
    ) : (
      <Invitation className="mx-auto max-w-2xl" title="Персонажа пока нет">
        Создайте его, и здесь появятся ваш уровень и грейд.
      </Invitation>
    );
  const failed = [city, me].filter((query) => query.isError);
  if (failed.length > 0)
    return (
      <LoadError
        error={failed[0].error}
        retrying={failed.some((query) => query.isFetching)}
        onRetry={() => failed.forEach((query) => void query.refetch())}
      />
    );
  return (
    <div role="status" className={COLUMNS}>
      <span className="sr-only">Загрузка…</span>
      <CardSkeleton className="h-150" />
      <CardSkeleton className="h-150" />
    </div>
  );
}

function Growth({ city, me }: { city: City; me: Me }) {
  return (
    <div className={COLUMNS}>
      <CharacterCard
        me={me}
        person={me.person}
        team={city.teams.find((team) => team.id === me.person.team_id)}
      />
      <div className="grid min-w-0 gap-3 md:gap-4">
        {/* Skills and their steps gave way to grades, which have a page of their own. */}
        <Link
          href="/growth"
          className="flex items-center justify-between gap-3 rounded-3xl bg-card p-4 font-medium outline-none hover:bg-card/70 focus-visible:ring-3 focus-visible:ring-ring sm:px-7 sm:py-5"
        >
          <span>
            Мой грейд
            <span className="block text-sm font-normal text-muted-foreground">
              Задачи для роста и линки за них
            </span>
          </span>
          <ArrowUpRightIcon
            className="size-5 text-muted-foreground"
            aria-hidden
          />
        </Link>
      </div>
    </div>
  );
}
