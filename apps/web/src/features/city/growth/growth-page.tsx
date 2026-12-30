"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { type City, type Clothing, type Me, useCity, useMe } from "../api";
import { CityHeader } from "../city-header";
import { CardSkeleton, GreyPage, LoadError, Panel } from "../home/parts";
import { Links } from "../links";
import { CharacterCard } from "./character-card";
import { withItem } from "./look";
import { Skills } from "./skills";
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
          Он появится, когда вас добавят в команду. Тогда здесь будут ваши
          навыки, шаги для роста и гардероб.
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

const TAB = "rounded-full px-5 data-active:bg-card";

function Growth({ city, me }: { city: City; me: Me }) {
  // Personal awards link here to show the clothes that they open.
  const wardrobeFirst = useSearchParams().get("tab") === "wardrobe";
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
        <Panel className="sm:p-7" aria-label="Рост и гардероб">
          <Tabs
            defaultValue={wardrobeFirst ? "wardrobe" : "growth"}
            className="gap-5"
            onValueChange={() => setTrying(null)}
          >
            <div className="flex items-center justify-between gap-3">
              <TabsList
                aria-label="Рост и гардероб"
                className="rounded-full p-1 group-data-horizontal/tabs:h-11"
              >
                <TabsTrigger value="growth" className={TAB}>
                  Рост
                </TabsTrigger>
                <TabsTrigger value="wardrobe" className={TAB}>
                  Гардероб
                </TabsTrigger>
              </TabsList>
              <Links amount={me.links} className="text-base" />
            </div>
            <TabsContent value="growth">
              <Skills skills={me.skills} />
            </TabsContent>
            <TabsContent value="wardrobe">
              <Wardrobe me={me} trying={trying} onTry={setTrying} />
            </TabsContent>
          </Tabs>
        </Panel>
        <StatusSharing shares={me.shares_status} />
      </div>
    </div>
  );
}
