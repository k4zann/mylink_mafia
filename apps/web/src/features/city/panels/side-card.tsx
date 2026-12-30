"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Building2Icon,
  ChevronRightIcon,
  HourglassIcon,
  NewspaperIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { type City, type Me, newsQuery, type Team } from "../api";
import { GoalLine } from "../goal";
import { Links } from "../links";
import { plural, TEAM_STATUS, teamReason } from "../statuses";
import { GOAL_HREF, NEWS_HREF, teamHref } from "./address";
import { linksText } from "./city-view";
import { Dot, FLOATING, MAIN_BUTTON, RoundIcon } from "./look";
import { CityLink } from "./navigation";
import { PanelError } from "./panel";

/** Beside the city, and under it on a phone: who the viewer is here, the news and the goal. */
export function SideCard({
  city,
  me,
  onRetryMe,
  className,
}: {
  city: City;
  /** Undefined while loading, null for people without a character. */
  me: Me | null | undefined;
  /** Set when `me` could not be loaded. */
  onRetryMe?: () => void;
  className?: string;
}) {
  const team = city.teams.find(({ id }) => id === city.viewer_team_id);
  return (
    <section
      aria-label="Ваша карточка"
      className={cn(FLOATING, "space-y-3 rounded-3xl p-3 lg:p-4", className)}
    >
      {onRetryMe ? (
        <PanelError onRetry={onRetryMe} />
      ) : me === null ? (
        <Invitation />
      ) : team ? (
        <TeamHeader team={team} />
      ) : (
        me && <Waiting />
      )}
      <div className="space-y-2">
        <NewsRow />
        {city.goal && (
          <CityLink href={GOAL_HREF} className={cn(ROW, "block")}>
            <GoalLine goal={city.goal} />
          </CityLink>
        )}
      </div>
    </section>
  );
}

const ROW =
  "rounded-2xl bg-muted px-3 py-2.5 text-[0.9375rem] outline-none hover:bg-[#e1e8f1] focus-visible:ring-3 focus-visible:ring-ring";

function NewsRow() {
  const count = useQuery(newsQuery).data?.items.length;
  return (
    <CityLink
      href={NEWS_HREF}
      className={cn(ROW, "flex h-11 items-center gap-2.5 font-medium")}
    >
      <NewspaperIcon className="size-5 shrink-0" aria-hidden />
      <span className="flex-1">Новости</span>
      {count !== undefined && (
        <span className="font-normal text-muted-foreground tabular-nums">
          <span aria-hidden>{count}</span>
          <span className="sr-only">
            {plural(count, "новость", "новости", "новостей")}
          </span>
        </span>
      )}
      <ChevronRightIcon className="size-4 shrink-0" aria-hidden />
    </CityLink>
  );
}

function TeamHeader({ team }: { team: Team }) {
  const status = TEAM_STATUS[team.status];
  return (
    <div className="flex items-center gap-1">
      <CityLink
        href={teamHref(team.key)}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring"
      >
        <RoundIcon icon={Building2Icon} className="size-11" />
        <span className="min-w-0">
          <span className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="text-lg leading-6 font-semibold tracking-tight">
              {team.name}
            </span>
            {team.ready_links === 0 && (
              <span className="text-sm whitespace-nowrap text-muted-foreground">
                ваша команда
              </span>
            )}
          </span>
          <span className="flex items-baseline gap-1.5 text-sm leading-4.5 text-muted-foreground">
            <Dot color={status.color} className="-translate-y-px" />
            {teamReason(team) ?? status.label}
          </span>
        </span>
      </CityLink>
      {team.ready_links > 0 ? (
        <CityLink
          href={teamHref(team.key, "goals")}
          aria-label={`Забрать ${linksText(team.ready_links)}`}
          className="flex h-10 items-center rounded-full bg-brand px-3 text-base font-bold text-white outline-none hover:bg-brand/85 focus-visible:ring-3 focus-visible:ring-ring"
        >
          <Links amount={`+${team.ready_links}`} className="font-bold" />
        </CityLink>
      ) : (
        <Links amount={team.links} className="px-1 text-lg font-semibold" />
      )}
    </div>
  );
}

/** Until an admin puts the viewer into a team. */
function Waiting() {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-3">
        <RoundIcon icon={HourglassIcon} className="size-11 bg-primary" />
        <p className="text-[0.9375rem] leading-5 font-semibold">
          Администратор скоро добавит вас в команду
        </p>
      </div>
      <p className="text-[0.9375rem] leading-5 text-muted-foreground">
        Пока можно читать новости, говорить спасибо коллегам и переодевать
        персонажа.
      </p>
    </div>
  );
}

/** People without a character can only look around, so they are invited to make one. */
function Invitation() {
  return (
    <div className="space-y-3">
      <div className="space-y-1 px-1">
        <h2 className="text-lg leading-6 font-semibold tracking-tight">
          Поселитесь в городе
        </h2>
        <p className="text-[0.9375rem] leading-5 text-muted-foreground">
          С персонажем можно войти в команду, благодарить коллег и помогать
          общей цели.
        </p>
      </div>
      <CityLink href="/city/character" className={MAIN_BUTTON}>
        Создать персонажа
      </CityLink>
    </div>
  );
}
