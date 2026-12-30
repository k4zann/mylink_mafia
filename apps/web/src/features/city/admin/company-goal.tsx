import { ChevronDownIcon, TargetIcon } from "lucide-react";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  type Admin,
  type City,
  cityActions,
  type CompanyGoal as Goal,
  useCityAction,
} from "../api";
import { Choice } from "../character/choice";
import { RewardPicture } from "../goal/reward-picture";
import { Links } from "../links";
import { Bar } from "../panels/look";
import { plural } from "../statuses";
import { ActionButton, FieldError, Note, restoreFocus, Section } from "./parts";

type Reward = Admin["rewards"][number];

/** What the admin does outside the app to keep each promise. */
const PROMISES: Record<string, string> = {
  coffee: "Угостите всех кофе и выпечкой",
  kindness: "Сделайте пожертвование от имени всех",
  lunch: "Организуйте обед для всех",
  evening: "Проведите вечер игр и пиццы",
};

const number = new Intl.NumberFormat("ru");

const dayMonth = { day: "numeric", month: "long" } as const;
// A start is a date without a time, so it is read and written in the same zone.
const startDay = new Intl.DateTimeFormat("ru", {
  ...dayMonth,
  timeZone: "UTC",
});
const givenDay = new Intl.DateTimeFormat("ru", {
  ...dayMonth,
  timeZone: "Asia/Almaty",
});

/** The company waits for the admin: to keep the promise or to choose the next goal. */
export const goalNeedsAdmin = (goal: Goal | null) => goal?.state !== "active";

export function CompanyGoal({
  city,
  admin,
  wide,
}: {
  city: City;
  admin: Admin;
  wide: boolean;
}) {
  const section = useRef<HTMLElement>(null);
  const onDone = () => restoreFocus(() => section.current);
  const { goal } = city;
  const reached = goal?.state === "reached";
  return (
    <Section
      ref={section}
      icon={TargetIcon}
      title="Цель компании"
      className={cn(wide && "lg:col-span-2", reached && "bg-[#e3f1ff]")}
    >
      {goal?.state === "active" && <ActiveGoal goal={goal} />}
      {goal && reached && <ReachedGoal goal={goal} onGiven={onDone} />}
      {(!goal || goal.state === "given") && (
        <NextGoal
          rewards={admin.rewards}
          people={city.teams.reduce((sum, team) => sum + team.members, 0)}
          onStarted={onDone}
        />
      )}
      <GivenGoals goals={admin.given_goals} />
    </Section>
  );
}

function ActiveGoal({ goal }: { goal: Goal }) {
  return (
    <>
      <div className="mt-4 flex items-center gap-4">
        <RewardPicture reward={goal.key} className="size-20" />
        <div className="min-w-0 flex-1">
          <p className="text-lg leading-snug font-semibold text-balance">
            {goal.name}
          </p>
          <p className="mt-1 mb-2 text-sm tabular-nums">
            <span className="font-semibold">{number.format(goal.links)}</span>{" "}
            из {number.format(goal.target)} линков
          </p>
          <Bar
            value={goal.links / goal.target}
            label={`Собрано на цель: ${goal.name}`}
            className="h-2.5"
          />
        </div>
      </div>
      <p className="mt-4 text-[0.9375rem]">
        При обычном темпе ещё{" "}
        {plural(
          goal.workdays_left,
          "рабочий день",
          "рабочих дня",
          "рабочих дней",
        )}
        .
      </p>
      <Note className="mt-1">
        Началась {startDay.format(new Date(goal.started_on))}. Следующую цель
        можно выбрать, когда эта будет выполнена.
      </Note>
    </>
  );
}

function ReachedGoal({ goal, onGiven }: { goal: Goal; onGiven: () => void }) {
  const give = useCityAction(cityActions.giveCompanyGoal);
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-4">
      <RewardPicture reward={goal.key} className="size-24 sm:size-28" />
      <div className="min-w-0 flex-[1_1_16rem]">
        <p className="text-2xl font-semibold tracking-tight">Цель достигнута</p>
        <p className="mt-1 text-pretty">
          {PROMISES[goal.key] ?? "Выполните обещание"} и отметьте здесь. Вместе
          собрали {number.format(goal.target)} линков.
        </p>
        <Note className="mt-1">
          Оплаты в приложении нет: здесь только отметка для всех.
        </Note>
      </div>
      <ActionButton
        className="h-12 px-7 text-base max-sm:w-full"
        pending={give.isPending}
        onClick={() => give.mutateAsync(undefined).then(onGiven, () => {})}
      >
        Обещание выполнено
      </ActionButton>
    </div>
  );
}

function NextGoal({
  rewards,
  people,
  onStarted,
}: {
  rewards: Reward[];
  people: number;
  onStarted: () => void;
}) {
  const [key, setKey] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const options = useRef<HTMLFieldSetElement>(null);
  const errorId = useId();
  const start = useCityAction(cityActions.startCompanyGoal);

  function submit(event: React.SubmitEvent) {
    event.preventDefault();
    if (start.isPending) return;
    if (!key) {
      setChecked(true);
      return options.current?.querySelector("input")?.focus();
    }
    start.mutateAsync(key).then(onStarted, () => {});
  }

  return (
    <form onSubmit={submit} noValidate>
      <p className="mt-3 text-pretty">
        Выберите, ради чего компания будет собирать линки дальше.
      </p>
      <fieldset
        ref={options}
        aria-describedby={errorId}
        className="mt-4 min-w-0"
      >
        <legend className="sr-only">Следующая цель</legend>
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {rewards.map((reward) => (
            <Choice
              key={reward.key}
              name="company-goal"
              label={rewardLabel(reward)}
              checked={reward.key === key}
              onChoose={() => setKey(reward.key)}
              className="rounded-3xl bg-muted p-4"
            >
              <RewardOption reward={reward} />
            </Choice>
          ))}
        </div>
      </fieldset>
      <Note>
        Размер цели: {plural(people, "человек", "человека", "человек")} × 6
        линков × рабочие дни. Поэтому с любой целью компания тратит в одном
        темпе. Линки, заработанные между целями, уже идут в зачёт.
      </Note>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <ActionButton
          type="submit"
          pending={start.isPending}
          className="max-sm:w-full"
        >
          Начать цель
        </ActionButton>
        <FieldError id={errorId}>
          {checked && !key ? "Сначала выберите цель" : undefined}
        </FieldError>
      </div>
    </form>
  );
}

function timeText({ workdays }: Reward) {
  const weeks = Math.max(1, Math.round(workdays / 5));
  // "Около" takes the genitive: "около 1 недели", "около 4 недель".
  return `Около ${plural(weeks, "недели", "недель", "недель")}`;
}

const costText = ({ cost }: Reward) => `примерно ${number.format(cost)} ₸`;

/** All that the option shows, for a screen reader. */
const rewardLabel = (reward: Reward) =>
  `${reward.name}. ${reward.text} ${timeText(reward)}, ${number.format(reward.target)} линков, ${costText(reward)}`;

function RewardOption({ reward }: { reward: Reward }) {
  return (
    <div className="flex h-full gap-4 xl:flex-col xl:gap-3">
      <RewardPicture reward={reward.key} className="size-16 xl:size-20" />
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="leading-snug font-semibold text-balance">{reward.name}</p>
        <p className="mt-1 text-sm text-pretty text-muted-foreground">
          {reward.text}
        </p>
        <div className="mt-auto pt-3 text-sm">
          <p className="flex flex-wrap justify-between gap-x-3">
            {timeText(reward)}
            <Links amount={number.format(reward.target)} />
          </p>
          <p className="mt-0.5 text-muted-foreground first-letter:uppercase">
            {costText(reward)}
          </p>
        </div>
      </div>
    </div>
  );
}

function GivenGoals({ goals }: { goals: Goal[] }) {
  if (goals.length === 0) return null;
  return (
    <details className="group mt-3">
      <summary className="-mx-2 flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 rounded-full px-2 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        Уже выполнено: {goals.length}
        <ChevronDownIcon
          className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none"
          aria-hidden
        />
      </summary>
      <ul>
        {goals.map((goal) => (
          <li key={goal.id} className="flex items-center gap-3 py-1.5">
            <RewardPicture reward={goal.key} className="size-10 rounded-xl" />
            <div className="min-w-0">
              <p className="text-[0.9375rem] leading-snug font-medium">
                {goal.name}
              </p>
              <p className="text-sm leading-snug text-muted-foreground">
                {number.format(goal.target)} линков
                {goal.given_at &&
                  `, ${givenDay.format(new Date(goal.given_at))}`}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </details>
  );
}
