"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  type City,
  type Clothing,
  cityActions,
  type Me,
  useCity,
  useCityAction,
  useMe,
} from "../api";
import { Invitation } from "../character/invitation";
import { CityHeader } from "../city-header";
import { CardSkeleton, GreyPage, LoadError, Panel } from "../home/parts";
import { CharacterCard } from "./character-card";
import { type Look, withItem } from "./look";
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
      <Invitation className="mx-auto max-w-2xl" title="Персонажа пока нет">
        Создайте его, и здесь появятся ваши навыки, шаги для роста и гардероб.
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

const TAB = "rounded-full px-5 data-active:bg-card";

function Growth({ city, me }: { city: City; me: Me }) {
  // Personal awards link here to show the clothes that they open.
  const wardrobeFirst = useSearchParams().get("tab") === "wardrobe";
  const wear = useCityAction(cityActions.wear, { quiet: true });
  // The clothes change at once; an error changes them back.
  const [nextLook, setNextLook] = useState<Look | null>(null);
  const person = { ...me.person, look: nextLook ?? me.person.look };

  function putOn(item: Pick<Clothing, "slot" | "key">) {
    setNextLook(withItem(person.look, item));
    wear.mutate(item.key, { onSettled: () => setNextLook(null) });
  }

  return (
    <div className={COLUMNS}>
      <CharacterCard
        me={me}
        person={person}
        team={city.teams.find((team) => team.id === me.person.team_id)}
      />
      <div className="grid min-w-0 gap-3 md:gap-4 lg:grid-rows-[1fr_auto] lg:self-stretch">
        <Panel className="sm:p-7" aria-label="Рост и гардероб">
          <Tabs
            defaultValue={wardrobeFirst ? "wardrobe" : "growth"}
            className="gap-5"
          >
            <TabsList
              aria-label="Рост и гардероб"
              className="relative z-20 rounded-full p-1 group-data-horizontal/tabs:h-11"
            >
              <TabsTrigger value="growth" className={TAB}>
                Рост
              </TabsTrigger>
              <TabsTrigger value="wardrobe" className={TAB}>
                Гардероб
              </TabsTrigger>
            </TabsList>
            <TabsContent value="growth">
              <Skills skills={me.skills} locked={person.team_id === null} />
            </TabsContent>
            <TabsContent value="wardrobe">
              <Wardrobe person={person} clothes={me.clothes} onWear={putOn} />
            </TabsContent>
          </Tabs>
        </Panel>
        <StatusSharing shares={me.shares_status} />
      </div>
    </div>
  );
}
