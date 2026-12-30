"use client";

import { CheckIcon, HourglassIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Confetti } from "../achievements/confetti";
import type { CompanyGoal, Me } from "../api";
import { Bar } from "../panels/look";
import { plural } from "../statuses";
import { givenDay, goalProgress, goalShare, workdaysText } from "./goal-text";
import { RewardPicture } from "./reward-picture";

const NO_GOAL = "Компания выбирает новую цель";

/** The body of the city's goal panel: what it is, how far it is, and the viewer's part. */
export function GoalDetails({
  goal,
  me,
}: {
  goal: CompanyGoal | null;
  me: Me | null | undefined;
}) {
  if (!goal)
    return (
      <div className="py-2">
        <p className="font-semibold">{NO_GOAL}</p>
        <p className="mt-1 text-sm text-pretty text-muted-foreground">
          Линки за работу уже копятся для неё.
        </p>
      </div>
    );
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-4">
        <span className="relative shrink-0">
          {goal.state === "reached" && (
            <ConfettiOnce key={goal.id} goalId={goal.id} />
          )}
          <RewardPicture
            reward={goal.key}
            className="relative size-24 rounded-3xl"
          />
        </span>
        <h3 className="text-xl leading-tight font-semibold tracking-tight text-balance">
          {goal.name}
        </h3>
      </div>
      <p className="text-sm leading-relaxed text-pretty">{goal.text}</p>
      <div>
        <p className="mb-2 text-2xl leading-none font-semibold tracking-tight tabular-nums">
          {goalProgress(goal)}
        </p>
        <Bar
          value={goalShare(goal)}
          label={`${goal.name}: ${goalProgress(goal)}`}
          className="h-2.5"
        />
        {goal.state === "active" && goal.workdays_left > 0 && (
          <p className="mt-2 text-sm text-muted-foreground">
            {workdaysText(goal.workdays_left)}
          </p>
        )}
      </div>
      <State goal={goal} />
      {me && (
        <p className="flex items-baseline justify-between gap-3 border-t pt-4 text-sm">
          Ваш вклад:
          <span className="text-base font-semibold tabular-nums">
            {plural(me.contribution, "линк", "линка", "линков")}
          </span>
        </p>
      )}
      <p className="text-sm text-pretty text-muted-foreground">
        Это получат все. Платит компания, в приложении платежей нет.
      </p>
    </div>
  );
}

function State({ goal }: { goal: CompanyGoal }) {
  if (goal.state === "active")
    return (
      <p className="rounded-2xl bg-muted px-4 py-3 text-sm">
        Приход вовремя <b className="font-semibold">+3</b>, задача{" "}
        <b className="font-semibold">+5</b>
      </p>
    );
  if (goal.state === "reached")
    return (
      <Message
        icon={<HourglassIcon className="text-[#855a00]" aria-hidden />}
        color="bg-[#fff4db]"
        title="Ждём компанию"
      >
        О дне и месте сообщим в новостях.
      </Message>
    );
  return (
    <Message
      icon={<CheckIcon className="text-[#11643a]" aria-hidden />}
      color="bg-[#e3f5ea]"
      title={`Обещание выполнено${goal.given_at ? `, ${givenDay(goal.given_at)}` : ""}`}
    >
      Новые линки копятся для следующей цели.
    </Message>
  );
}

function Message({
  icon,
  color,
  title,
  children,
}: {
  icon: React.ReactNode;
  color: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="status"
      className={`flex gap-3 rounded-2xl px-4 py-3 text-sm [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0 ${color}`}
    >
      {icon}
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-pretty text-[#4a5468]">{children}</p>
      </div>
    </div>
  );
}

const CELEBRATED = "mycity-celebrated-goal";

/** Each person sees the confetti the first time they open a reached goal. */
function ConfettiOnce({ goalId }: { goalId: number }) {
  const [first] = useState(
    () => localStorage.getItem(CELEBRATED) !== String(goalId),
  );
  useEffect(() => localStorage.setItem(CELEBRATED, String(goalId)), [goalId]);
  return first && <Confetti />;
}

/** One line with a bar for small places, such as the card beside the city. No link inside. */
export function GoalLine({ goal }: { goal: CompanyGoal | null }) {
  if (!goal) return <span className="block text-sm">{NO_GOAL}</span>;
  return (
    <div className="grid gap-1.5 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="font-medium">{goal.name}</span>
        <span className="text-muted-foreground tabular-nums">
          {goal.state === "active" ? goalProgress(goal) : "Цель достигнута"}
        </span>
      </div>
      <Bar value={goalShare(goal)} label={goal.name} />
    </div>
  );
}
