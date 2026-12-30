"use client";

import { ArrowRightIcon, CheckIcon, MapPinIcon } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import {
  type City,
  cityActions,
  type Me,
  type Quest,
  useCityAction,
} from "../api";
import { Avatar } from "../avatar";
import { personHref, questHref } from "./address";
import { linksText, nextQuest } from "./city-view";
import { LinksIcon } from "./links-icon";
import { MainButton, RoundIcon } from "./look";
import { CityLink, useGoTo } from "./navigation";
import { Panel } from "./panel";
import { QUEST_ICONS } from "./quest-icons";

export function QuestPanel({
  quest,
  me,
  city,
}: {
  quest: Quest;
  me: Me;
  city: City;
}) {
  const answer = useCityAction(cityActions.answerQuest, { quiet: true });
  const colleague = city.people.find(
    (person) => person.id === quest.colleague_id,
  );
  const teamName = (id: number) =>
    city.teams.find((team) => team.id === id)?.name;
  const place = {
    cafe: "Кафе",
    square: "Площадь",
    team: teamName(me.person.team_id),
  }[quest.place];
  // The answer is shown together with what it brought.
  const done = quest.answer !== null && !answer.isPending;

  return (
    <Panel
      icon={<RoundIcon icon={QUEST_ICONS[quest.key]} />}
      title={quest.title}
      subtitle={
        <span className="flex items-center gap-1">
          <MapPinIcon className="size-4" aria-hidden />
          {place}, меньше минуты
        </span>
      }
    >
      <div className="space-y-4">
        {colleague && (
          <CityLink
            href={personHref(colleague.id)}
            className="flex items-center gap-3 rounded-2xl bg-muted p-3 outline-none focus-visible:ring-3 focus-visible:ring-ring"
          >
            <Avatar
              person={colleague}
              className="size-14 shrink-0 rounded-full"
            />
            <span className="min-w-0">
              <span className="block text-lg leading-6 font-semibold tracking-tight">
                {colleague.name}
              </span>
              <span className="block text-sm text-muted-foreground">
                {colleague.position}
              </span>
              <span className="block text-sm text-muted-foreground">
                Команда «{teamName(colleague.team_id)}»
              </span>
            </span>
          </CityLink>
        )}
        <p className="text-lg leading-6">{quest.text}</p>
        <div>
          <ul className="space-y-2">
            {quest.options.map((option, index) => {
              const chosen = done && quest.answer === index;
              const sending =
                answer.isPending && answer.variables.option === index;
              return (
                <li key={option}>
                  <button
                    type="button"
                    disabled={done || answer.isPending}
                    aria-pressed={chosen}
                    onClick={() =>
                      answer.mutate({ quest: quest.key, option: index })
                    }
                    className={cn(
                      "flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-2.5 text-left text-[0.9375rem] outline-none focus-visible:ring-3 focus-visible:ring-ring enabled:hover:bg-muted",
                      done && !chosen && "text-muted-foreground",
                      chosen &&
                        "border-transparent bg-[#dcf5e6] font-medium text-[#11643a]",
                    )}
                  >
                    {option}
                    {sending && <Spinner aria-hidden />}
                    {chosen && (
                      <CheckIcon className="size-5 shrink-0" aria-hidden />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          <div aria-live="polite" className="not-empty:mt-4">
            {done && (
              <QuestResult
                quest={quest}
                quests={me.quests}
                message={answer.data?.message}
              />
            )}
          </div>
        </div>
      </div>
    </Panel>
  );
}

function QuestResult({
  quest,
  quests,
  message,
}: {
  quest: Quest;
  quests: Quest[];
  /** What the answer brought, bonuses included. Unknown when the quest is opened again. */
  message?: string;
}) {
  const goTo = useGoTo();
  const next = nextQuest(quests, quest.key);
  return (
    <div className="space-y-3 rounded-2xl bg-primary p-4 text-primary-foreground motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2">
      <p className="flex items-start gap-2 text-lg leading-6 font-semibold">
        <LinksIcon className="size-6 shrink-0" />
        {message ?? `+${linksText(quest.links)}`}
      </p>
      {quest.explanation && (
        <p className="text-sm leading-5 text-primary-foreground/80">
          {quest.explanation}
        </p>
      )}
      {next ? (
        <MainButton onClick={() => goTo(questHref(next.key))}>
          Дальше: {next.title}
          <ArrowRightIcon aria-hidden />
        </MainButton>
      ) : (
        <p className="border-t border-white/15 pt-3 text-[0.9375rem] font-medium">
          {message
            ? "Все три задания выполнены."
            : "Все три задания выполнены: ещё +10 вам и +20 команде."}
        </p>
      )}
    </div>
  );
}
