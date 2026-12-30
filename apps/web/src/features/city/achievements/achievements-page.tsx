"use client";

import { useState } from "react";
import {
  type Award,
  type City,
  cityActions,
  type Me,
  useCity,
  useCityAction,
  useMe,
} from "../api";
import { CityHeader } from "../city-header";
import { CardSkeleton, GreyPage, LoadError, Panel } from "../home/parts";
import { AwardCard } from "./award-card";
import { AwardDialog } from "./award-dialog";

const GROUPS: { level: Award["level"]; title: string }[] = [
  { level: "company", title: "Компания" },
  { level: "team", title: "Команды" },
  { level: "personal", title: "Личные" },
];

export function AchievementsPage() {
  return (
    <GreyPage>
      <CityHeader />
      <main className="mx-auto w-full max-w-5xl px-3 pt-4 pb-12 sm:px-6 lg:pt-8">
        <Content />
      </main>
    </GreyPage>
  );
}

function Content() {
  const city = useCity();
  const me = useMe();

  if (city.data && me.data !== undefined)
    return me.data ? (
      <Awards city={city.data} me={me.data} />
    ) : (
      <>
        <Title />
        <Panel className="mt-6 py-12 text-center text-balance sm:py-14">
          <p className="font-medium">Награды собирают жители города</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            Вы пока не состоите в команде. Награды компании и команд можно
            увидеть в самом городе.
          </p>
        </Panel>
      </>
    );
  const failed = [city, me].filter((query) => query.isError);
  return (
    <>
      <Title />
      <div className="mt-6">
        {failed.length > 0 ? (
          <LoadError
            error={failed[0].error}
            retrying={failed.some((query) => query.isFetching)}
            onRetry={() => failed.forEach((query) => void query.refetch())}
          />
        ) : (
          <div role="status" className="grid gap-3 md:grid-cols-2">
            <span className="sr-only">Загрузка…</span>
            {["a", "b", "c", "d", "e", "f"].map((key) => (
              <CardSkeleton key={key} className="h-24" />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

const Title = () => (
  <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
    Достижения
  </h1>
);

function Awards({ city, me }: { city: City; me: Me }) {
  // The dialog keeps its award while it closes.
  const [collected, setCollected] = useState<Award | null>(null);
  const [open, setOpen] = useState(false);
  const collect = useCityAction(cityActions.collectAward, { quiet: true });
  const received = me.awards.filter((award) => award.state === "received");
  const teamName = (award: Award) =>
    city.teams.find((team) => team.id === award.team_id)?.name;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <Title />
        <p className="text-muted-foreground" role="status">
          Получено {received.length} из {me.awards.length}
        </p>
      </div>
      {GROUPS.map(({ level, title }) => (
        <section key={level} aria-labelledby={level} className="mt-8">
          <h2 id={level} className="mb-3 font-semibold">
            {title}
          </h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {me.awards
              .filter((award) => award.level === level)
              .map((award) => (
                <li key={award.id} className="min-w-0">
                  <AwardCard
                    award={award}
                    teams={city.teams}
                    teamName={teamName(award)}
                    collecting={
                      collect.isPending && collect.variables === award.id
                    }
                    onCollect={() =>
                      collect.mutate(award.id, {
                        onSuccess: () => {
                          setCollected(award);
                          setOpen(true);
                        },
                      })
                    }
                  />
                </li>
              ))}
          </ul>
        </section>
      ))}
      <AwardDialog
        award={collected}
        teams={city.teams}
        teamName={collected ? teamName(collected) : undefined}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
