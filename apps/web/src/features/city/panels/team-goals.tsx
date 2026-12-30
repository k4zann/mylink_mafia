"use client";

import { CheckIcon } from "lucide-react";
import { cityActions, type TeamDetails, useCityAction } from "../api";
import { Links } from "../links";
import { plural } from "../statuses";
import { linksText } from "./city-view";
import { Bar, MainButton } from "./look";

type Goal = TeamDetails["goals"][number];

export function TeamGoals({ goals, own }: { goals: Goal[]; own: boolean }) {
  const collect = useCityAction(cityActions.collectGoal);
  return (
    <div>
      <ul className="divide-y">
        {goals.map((goal) => (
          <li key={goal.key} className="space-y-2.5 py-4 first:pt-1">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-[0.9375rem] font-medium">{goal.title}</h3>
              <Links amount={goal.links} className="font-semibold" />
            </div>
            <p className="-mt-1.5 leading-5 text-muted-foreground">
              {goal.meaning}
            </p>
            {goal.state === "in_progress" && <Progress goal={goal} />}
            {goal.state === "ready" &&
              (own ? (
                <MainButton
                  pending={collect.isPending && collect.variables === goal.key}
                  disabled={collect.isPending}
                  onClick={() => collect.mutate(goal.key)}
                >
                  Забрать {linksText(goal.links)}
                </MainButton>
              ) : (
                <p className="text-muted-foreground">
                  Выполнено, команда может забрать линки
                </p>
              ))}
            {goal.state === "collected" && (
              <p className="flex items-center gap-1.5 text-[#157a42]">
                <CheckIcon className="size-4" aria-hidden />
                Выполнено, линки получены
              </p>
            )}
          </li>
        ))}
      </ul>
      <p className="border-t pt-4 text-muted-foreground">
        Каждая цель приносит линки один раз в неделю.
      </p>
    </div>
  );
}

function Progress({ goal }: { goal: Goal }) {
  if (goal.note) return <p className="text-muted-foreground">{goal.note}</p>;
  return (
    <div className="flex items-center gap-3">
      <Bar
        value={goal.done / goal.total}
        label={goal.title}
        className="flex-1"
      />
      <span className="text-muted-foreground tabular-nums">
        {goal.done} из{" "}
        {goal.key === "on_time"
          ? plural(goal.total, "дня", "дней", "дней")
          : goal.total}
      </span>
    </div>
  );
}
