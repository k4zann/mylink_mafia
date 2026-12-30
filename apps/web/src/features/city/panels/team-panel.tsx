"use client";

import { useQuery } from "@tanstack/react-query";
import { Building2Icon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { type City, type Team, teamQuery } from "../api";
import { Links } from "../links";
import { TEAM_STATUS } from "../statuses";
import { type TeamTab, teamHref } from "./address";
import { Dot, RoundIcon, SEGMENT, SEGMENTS } from "./look";
import { useGoTo } from "./navigation";
import { Panel, PanelError } from "./panel";
import { TeamGoals } from "./team-goals";
import { TeamNow } from "./team-now";
import { TeamShop } from "./team-shop";

export function TeamPanel({
  team,
  tab,
  city,
}: {
  team: Team;
  tab: TeamTab;
  city: City;
}) {
  const goTo = useGoTo();
  const details = useQuery(teamQuery(team.id));
  const own = team.id === city.viewer_team_id;
  const status = TEAM_STATUS[team.status];

  return (
    <Panel
      icon={
        <RoundIcon
          icon={Building2Icon}
          className={own ? undefined : "bg-primary"}
        />
      }
      overline={own ? "Ваша команда" : undefined}
      title={team.name}
      subtitle={
        <span className="flex items-center gap-1.5">
          <Dot color={status.color} />
          {status.label}
        </span>
      }
      aside={<Links amount={team.links} className="text-lg font-semibold" />}
    >
      <Tabs
        value={tab}
        onValueChange={(value) =>
          goTo(teamHref(team.key, value as TeamTab), { replace: true })
        }
        className="gap-4"
      >
        <TabsList className={SEGMENTS}>
          <TabsTrigger value="now" className={SEGMENT}>
            Сейчас
          </TabsTrigger>
          <TabsTrigger value="goals" className={SEGMENT}>
            Цели
            {own && team.ready_links > 0 && (
              <span className="size-1.5 rounded-full bg-brand">
                <span className="sr-only">Можно забрать линки</span>
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="shop" className={SEGMENT}>
            Магазин
          </TabsTrigger>
        </TabsList>
        <TabsContent value="now">
          <TeamNow team={team} city={city} help={details.data?.help} />
        </TabsContent>
        {details.data ? (
          <>
            <TabsContent value="goals">
              <TeamGoals goals={details.data.goals} own={own} />
            </TabsContent>
            <TabsContent value="shop">
              <TeamShop shop={details.data.shop} team={team} own={own} />
            </TabsContent>
          </>
        ) : (
          tab !== "now" &&
          (details.isError ? (
            <PanelError onRetry={() => details.refetch()} />
          ) : (
            <div role="status" className="space-y-3">
              <span className="sr-only">Загрузка</span>
              <Skeleton className="h-16 rounded-2xl" />
              <Skeleton className="h-16 rounded-2xl" />
              <Skeleton className="h-16 rounded-2xl" />
            </div>
          ))
        )}
      </Tabs>
    </Panel>
  );
}
