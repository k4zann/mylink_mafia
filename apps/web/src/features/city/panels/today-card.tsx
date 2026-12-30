"use client";

import {
  Building2Icon,
  ChevronDownIcon,
  ChevronRightIcon,
  HourglassIcon,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { City, Me, Team } from "../api";
import { Links } from "../links";
import { NewsList } from "../news";
import { TEAM_STATUS, teamReason } from "../statuses";
import { teamHref } from "./address";
import { goalOf, linksText } from "./city-view";
import { Bar, Dot, FLOATING, MAIN_BUTTON, RoundIcon } from "./look";
import { CityLink } from "./navigation";
import { PanelError } from "./panel";

/** The viewer's team, today's news and own goal. On a phone it starts folded. */
export function TodayCard({
  team,
  city,
  me,
  className,
}: {
  /** Undefined until an admin puts the viewer into a team. */
  team: Team | undefined;
  city: City;
  me: Me;
  className?: string;
}) {
  const [unfolded, setUnfolded] = useState(false);
  return (
    <section
      aria-label="Сегодня"
      className={cn(
        FLOATING,
        "flex max-h-[calc(100dvh-14rem)] flex-col overflow-hidden rounded-3xl lg:max-h-[calc(100dvh-164px)]",
        className,
      )}
    >
      <div className="flex shrink-0 items-center gap-1 p-3 lg:p-4 lg:pb-3">
        {team ? <TeamHeader team={team} /> : <WaitingHeader />}
        <button
          type="button"
          aria-expanded={unfolded}
          onClick={() => setUnfolded(!unfolded)}
          className="ml-1 flex h-10 shrink-0 items-center gap-1 rounded-full bg-muted pr-2 pl-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring lg:hidden"
        >
          Сегодня
          <ChevronDownIcon
            className={cn(
              "size-4 transition-transform motion-reduce:transition-none",
              !unfolded && "rotate-180",
            )}
            aria-hidden
          />
        </button>
      </div>
      <div
        className={cn(
          "min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 lg:block",
          !unfolded && "hidden",
        )}
      >
        {!team && (
          <p className="pb-3 text-[0.9375rem] leading-5 text-muted-foreground">
            Пока можно читать новости, говорить спасибо коллегам, выбрать цель и
            переодеть персонажа.
          </p>
        )}
        <h2 className="pb-1 font-semibold max-lg:sr-only">Сегодня</h2>
        <NewsList city={city} me={me} compact />
      </div>
      <div className={cn("shrink-0 p-2 lg:block", !unfolded && "hidden")}>
        <GoalLine me={me} />
      </div>
    </section>
  );
}

function TeamHeader({ team }: { team: Team }) {
  const status = TEAM_STATUS[team.status];
  return (
    <>
      <CityLink
        href={teamHref(team.key)}
        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring lg:gap-3"
      >
        <RoundIcon icon={Building2Icon} className="size-10 lg:size-11" />
        <span className="min-w-0">
          <span className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="text-lg leading-6 font-semibold tracking-tight">
              {team.name}
            </span>
            {team.ready_links === 0 && (
              <span className="text-sm whitespace-nowrap text-muted-foreground max-lg:hidden">
                ваша команда
              </span>
            )}
          </span>
          <span className="flex items-baseline gap-1.5 text-[0.8125rem] leading-4.5 text-muted-foreground lg:text-sm">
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
        <Links
          amount={team.links}
          className="px-1 text-lg font-semibold max-lg:hidden"
        />
      )}
    </>
  );
}

function WaitingHeader() {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2.5 lg:gap-3">
      <RoundIcon
        icon={HourglassIcon}
        className="size-10 bg-primary lg:size-11"
      />
      <p className="text-[0.9375rem] leading-5 font-semibold">
        Администратор скоро добавит вас в команду
      </p>
    </div>
  );
}

function GoalLine({ me }: { me: Me }) {
  const goal = goalOf(me);
  const enough = goal && me.links >= goal.price;
  return (
    <CityLink
      href="/home#goal"
      className="block rounded-2xl bg-muted px-3 py-2.5 text-[0.9375rem] outline-none hover:bg-[#e1e8f1] focus-visible:ring-3 focus-visible:ring-ring"
    >
      <span className="flex items-center gap-2">
        <span className="min-w-0 flex-1 font-medium">
          {goal
            ? `Цель: ${goal.name.toLowerCase()}`
            : "Выбрать цель для линков"}
        </span>
        {goal &&
          (enough ? (
            <span className="font-medium text-[#157a42]">Можно получить</span>
          ) : (
            <span className="text-muted-foreground tabular-nums">
              {me.links} из {goal.price}
            </span>
          ))}
        <ChevronRightIcon className="size-4 shrink-0" aria-hidden />
      </span>
      {goal && !enough && (
        <Bar
          value={me.links / goal.price}
          label={`Цель: ${goal.name}`}
          className="mt-2"
        />
      )}
    </CityLink>
  );
}

/** Instead of the card, when the viewer's data could not be loaded. */
export function TodayError({
  onRetry,
  className,
}: {
  onRetry: () => void;
  className?: string;
}) {
  return (
    <section
      aria-label="Сегодня"
      className={cn(FLOATING, "rounded-3xl p-3", className)}
    >
      <PanelError onRetry={onRetry} />
    </section>
  );
}

/** People without a character can only look around, so they are invited to make one. */
export function GuestCard({ className }: { className?: string }) {
  return (
    <section
      aria-label="Приглашение"
      className={cn(FLOATING, "space-y-3 rounded-3xl p-4", className)}
    >
      <div className="space-y-1">
        <h2 className="text-lg leading-6 font-semibold tracking-tight">
          Поселитесь в городе
        </h2>
        <p className="text-[0.9375rem] leading-5 text-muted-foreground">
          С персонажем можно войти в команду, благодарить коллег и копить линки
          на настоящий кофе.
        </p>
      </div>
      <CityLink href="/city/character" className={MAIN_BUTTON}>
        Создать персонажа
      </CityLink>
    </section>
  );
}
