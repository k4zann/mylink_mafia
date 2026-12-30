"use client";

import {
  Building2Icon,
  CheckIcon,
  ChevronDownIcon,
  GiftIcon,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { Me, Quest, Team } from "../api";
import { Links } from "../links";
import { plural, TEAM_STATUS, teamReason } from "../statuses";
import { questHref, teamHref } from "./address";
import { linksText } from "./city-view";
import { Dot, FLOATING, MAIN_BUTTON, RoundIcon } from "./look";
import { CityLink } from "./navigation";
import { PanelError } from "./panel";
import { QUEST_ICONS } from "./quest-icons";

/** The viewer's day: the team and the three quests. On a phone it starts folded. */
export function TodayCard({
  team,
  me,
  className,
}: {
  team: Team;
  me: Me;
  className?: string;
}) {
  const [unfolded, setUnfolded] = useState(false);
  const status = TEAM_STATUS[team.status];
  const done = me.quests.filter((quest) => quest.answer !== null).length;

  return (
    <section
      aria-label="Мой день"
      className={cn(FLOATING, "rounded-3xl", className)}
    >
      <div className="flex items-center gap-1 p-3 lg:p-4 lg:pb-2">
        <CityLink
          href={teamHref(team.key)}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl lg:gap-3 outline-none focus-visible:ring-3 focus-visible:ring-ring"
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
              {teamReason(team) ?? (
                <>
                  <span className="max-lg:hidden">{status.label}</span>
                  <span className="lg:hidden">Ваша команда</span>
                </>
              )}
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
        <button
          type="button"
          aria-expanded={unfolded}
          onClick={() => setUnfolded(!unfolded)}
          className="ml-1 flex h-10 shrink-0 items-center gap-1 rounded-full bg-muted pr-2 pl-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring lg:hidden"
        >
          <span className="sr-only">Задания дня: </span>
          <span aria-hidden>
            {done}/{me.quests.length}
          </span>
          <span className="sr-only">
            выполнено {done} из {me.quests.length}
          </span>
          <ChevronDownIcon
            className={cn(
              "size-4 transition-transform motion-reduce:transition-none",
              !unfolded && "rotate-180",
            )}
            aria-hidden
          />
        </button>
      </div>
      <div className={cn("px-4 pb-4 lg:block", !unfolded && "hidden")}>
        <div className="flex items-center justify-between gap-3 py-2">
          <h2 className="font-semibold">Задания дня</h2>
          <Week days={me.quest_week} />
        </div>
        <ul>
          {me.quests.map((quest) => (
            <li key={quest.key}>
              <QuestRow quest={quest} />
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-muted-foreground">
          {done === me.quests.length
            ? "Все задания выполнены. Новые появятся в следующий рабочий день."
            : "За все три ещё +10 вам и +20 команде"}
        </p>
      </div>
    </section>
  );
}

function QuestRow({ quest }: { quest: Quest }) {
  const done = quest.answer !== null;
  const Icon = done ? CheckIcon : QUEST_ICONS[quest.key];
  return (
    <CityLink
      href={questHref(quest.key)}
      className="-mx-2 flex min-h-12 items-center gap-3 rounded-2xl px-2 py-1 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
    >
      <span
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-full",
          done ? "bg-[#dcf5e6] text-[#157a42]" : "bg-muted",
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <span
        className={cn(
          "min-w-0 flex-1 leading-5 font-medium",
          done && "font-normal text-muted-foreground",
        )}
      >
        {quest.title}
      </span>
      {done ? (
        <span className="text-sm text-muted-foreground">Готово</span>
      ) : (
        <Links amount={quest.links} className="font-semibold" />
      )}
    </CityLink>
  );
}

const weekday = new Intl.DateTimeFormat("ru", {
  weekday: "short",
  timeZone: "UTC",
});
const DAY_STATES: Record<Me["quest_week"][number]["state"], string> = {
  done: "задания выполнены",
  today: "сегодня",
  missed: "пропущено",
  future: "впереди",
};

function Week({ days }: { days: Me["quest_week"] }) {
  const left = days.filter((day) => day.state !== "done").length;
  return (
    <ol className="flex items-center gap-1" title="Задания на этой неделе">
      {days.map(({ day, state }) => {
        const name = weekday.format(new Date(day));
        return (
          <li
            key={day}
            className={cn(
              "grid size-6.5 place-items-center rounded-full bg-muted text-[0.6875rem] font-medium text-muted-foreground capitalize",
              state === "done" && "bg-primary text-primary-foreground",
              state === "today" && "bg-brand font-bold text-foreground",
              state === "missed" && "line-through",
            )}
          >
            {state === "done" ? (
              <CheckIcon className="size-3.5" strokeWidth={3} aria-hidden />
            ) : (
              <span aria-hidden>{name}</span>
            )}
            <span className="sr-only">
              {name}: {DAY_STATES[state]}
            </span>
          </li>
        );
      })}
      <li className="grid size-6.5 place-items-center text-muted-foreground">
        <GiftIcon className="size-4" aria-hidden />
        <span className="sr-only">
          За все пять дней ещё 20 линков, осталось{" "}
          {plural(left, "день", "дня", "дней")}
        </span>
      </li>
    </ol>
  );
}

/** Instead of the day, when it could not be loaded. */
export function TodayError({
  onRetry,
  className,
}: {
  onRetry: () => void;
  className?: string;
}) {
  return (
    <section
      aria-label="Мой день"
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
          Персонаж откроет вам задания дня, линки и голос в команде.
        </p>
      </div>
      <CityLink href="/city/character" className={MAIN_BUTTON}>
        Создать персонажа
      </CityLink>
    </section>
  );
}
