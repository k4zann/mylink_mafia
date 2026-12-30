"use client";

import { ArrowUpRightIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { type City, type Clothing, type Me, useCity, useMe } from "../api";
import { CityHeader } from "../city-header";
import { CardSkeleton, GreyPage, LoadError, Panel } from "../home/parts";
import { Links } from "../links";
import { CharacterCard } from "./character-card";
import { withItem } from "./look";
import { StatusSharing } from "./status-sharing";
import { Wardrobe } from "./wardrobe";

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
      <Panel className="mx-auto max-w-xl py-14 text-center text-balance sm:py-16">
        <h2 className="text-lg font-semibold">Персонажа пока нет</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Он появится, когда вас добавят в команду. Тогда здесь будет ваш
          гардероб.
        </p>
      </Panel>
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
  // An item the character tries on before it is worn or bought.
  const [trying, setTrying] = useState<Clothing | null>(null);
  const { look } = me.person;
  const person = {
    ...me.person,
    look: trying ? withItem(look, trying) : look,
  };

  return (
    <div className={COLUMNS}>
      <CharacterCard
        me={me}
        person={person}
        team={city.teams.find((team) => team.id === me.person.team_id)}
        trying={trying && !trying.owned ? trying.name : null}
      />
      <div className="grid min-w-0 gap-3 md:gap-4">
        <Panel className="sm:p-7" aria-labelledby="wardrobe">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 id="wardrobe" className="text-xl font-medium tracking-tight">
              Гардероб
            </h2>
            <Links amount={me.links} className="text-base" />
          </div>
          <Wardrobe me={me} trying={trying} onTry={setTrying} />
        </Panel>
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
        <StatusSharing shares={me.shares_status} />
      </div>
    </div>
  );
}
