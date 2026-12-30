"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type { City, Team } from "../api";
import { type RankingTab, rankingHref, teamHref } from "./address";
import { byGrowth, byPlace, growthPlace, placeText, signed } from "./city-view";
import { Bar, SEGMENT, SEGMENTS } from "./look";
import { CityLink, useGoTo } from "./navigation";
import { Panel } from "./panel";

export function RankingPanel({ city, tab }: { city: City; tab: RankingTab }) {
  const goTo = useGoTo();
  const own = city.teams.find((team) => team.id === city.viewer_team_id);
  return (
    <Panel
      title="Рейтинг команд"
      subtitle={own ? placeText(own, city.teams) : "Баллы за эту неделю"}
    >
      <Tabs
        value={tab}
        onValueChange={(value) =>
          goTo(rankingHref(value as RankingTab), { replace: true })
        }
        className="gap-4"
      >
        <TabsList className={SEGMENTS}>
          <TabsTrigger value="score" className={SEGMENT}>
            Баллы недели
          </TabsTrigger>
          <TabsTrigger value="growth" className={SEGMENT}>
            Кто вырос
          </TabsTrigger>
        </TabsList>
        <TabsContent value="score">
          <Rows
            teams={byPlace(city.teams)}
            ownId={own?.id}
            place={(team) => team.place}
            value={(team) => team.score}
          />
        </TabsContent>
        <TabsContent value="growth">
          <Rows
            teams={byGrowth(city.teams)}
            ownId={own?.id}
            place={(team) => growthPlace(team, city.teams)}
            value={(team) => signed(team.growth)}
          />
          <p className="mt-2 px-4 text-muted-foreground">
            Разница с баллами прошлой недели
          </p>
        </TabsContent>
      </Tabs>
      {own && <ScoreParts team={own} />}
      <p className="mt-4 text-sm leading-5 text-muted-foreground">
        В пятницу команды на первом месте и команды с лучшим ростом получат по
        50 линков. Размер команды на баллы не влияет.
      </p>
    </Panel>
  );
}

function Rows({
  teams,
  ownId,
  place,
  value,
}: {
  teams: Team[];
  ownId?: number;
  place: (team: Team) => number;
  value: (team: Team) => number | string;
}) {
  return (
    <ol className="space-y-0.5 text-base">
      {teams.map((team) => {
        const own = team.id === ownId;
        const position = place(team);
        return (
          <li key={team.id}>
            <CityLink
              href={teamHref(team.key)}
              className={cn(
                "flex h-10 items-center rounded-full px-4 font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring",
                own && "bg-brand font-bold text-white hover:bg-brand/85",
              )}
            >
              <span
                className={cn(
                  "w-9 tabular-nums",
                  !own &&
                    (position <= 3
                      ? "font-bold"
                      : "font-normal text-muted-foreground"),
                )}
              >
                {position}
              </span>
              <span className="flex-1">
                {team.name}
                {own && <span className="sr-only">, ваша команда</span>}
              </span>
              <span className="font-semibold tabular-nums">{value(team)}</span>
            </CityLink>
          </li>
        );
      })}
    </ol>
  );
}

/** The most points each part can give (section 6.4 of the spec). */
const PARTS = [
  { key: "on_time", label: "Приходим вовремя", max: 30 },
  { key: "tasks", label: "Задачи в срок", max: 30 },
  { key: "goal", label: "Цель команды", max: 25 },
  { key: "learning", label: "Обучение и рост", max: 15 },
] as const;

function ScoreParts({ team }: { team: Team }) {
  return (
    <section className="mt-5 space-y-3 rounded-2xl bg-muted p-4">
      <h3 className="flex justify-between gap-3 text-base font-semibold">
        Баллы {team.name}
        <span className="tabular-nums">{team.score} из 100</span>
      </h3>
      {PARTS.map(({ key, label, max }) => (
        <div key={key} className="space-y-1.5 text-sm">
          <p className="flex justify-between gap-3">
            {label}
            <span className="text-muted-foreground tabular-nums">
              {team.score_parts[key]} из {max}
            </span>
          </p>
          <Bar value={team.score_parts[key] / max} label={label} />
        </div>
      ))}
    </section>
  );
}
