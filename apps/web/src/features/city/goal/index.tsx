"use client";

import { GiftIcon, HourglassIcon, TargetIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Confetti } from "../achievements/confetti";
import { cityActions, type Me, type Reward, useCityAction } from "../api";
import { formatDay } from "../home/dates";
import { Panel, PanelTitle } from "../home/parts";
import { Bar, CITY_COLORS, MainButton } from "../panels/look";
import { goalOf, missingText, requestsOf } from "./progress";
import { RewardChoice, WHO_PAYS } from "./reward-choice";
import { RewardPicture } from "./reward-picture";

/** The real thing a person saves links for. `/home#goal` opens the page at this card. */
export function GoalCard({ me, className }: { me: Me; className?: string }) {
  const card = useRef<HTMLElement>(null);
  const [choosing, setChoosing] = useState(false);
  // The card shows the result, so there is no toast. It is kept here and not in
  // Progress, which disappears as soon as the links are spent.
  const claim = useCityAction(cityActions.claimReward, { quiet: true });
  const goal = goalOf(me);
  const { waiting, given } = requestsOf(me.requests);

  // The card appears after the page has loaded, too late for the browser to find it.
  useEffect(() => {
    if (window.location.hash === "#goal") card.current?.scrollIntoView();
  }, []);

  return (
    <Panel
      id="goal"
      ref={card}
      aria-labelledby="goal-title"
      className={cn("scroll-mt-20", className)}
    >
      <div className="flex items-center justify-between gap-2">
        <PanelTitle id="goal-title" icon={TargetIcon}>
          Моя цель
        </PanelTitle>
        {goal && (
          <Button
            variant="secondary"
            className="h-9 rounded-full px-4"
            onClick={() => setChoosing(true)}
          >
            Сменить
          </Button>
        )}
      </div>
      {waiting ? (
        <Request
          reward={waiting.reward}
          title={`${waiting.name}: ждём компанию`}
          waiting
          celebrating={claim.isSuccess}
        >
          Передадут лично. Мы сообщим, когда всё будет готово.
        </Request>
      ) : (
        given?.given_at && (
          <Request reward={given.reward} title={`${given.name}: получено`}>
            {formatDay(given.given_at)}. Вы это заслужили!
          </Request>
        )
      )}
      {goal ? (
        <Progress
          goal={goal}
          links={me.links}
          waitingFor={waiting?.name}
          claiming={claim.isPending}
          onClaim={() => claim.mutate(goal.key)}
        />
      ) : waiting ? (
        <Button
          variant="secondary"
          className="mt-3 h-11 w-full rounded-full"
          onClick={() => setChoosing(true)}
        >
          Выбрать следующую цель
        </Button>
      ) : (
        <>
          <p className="mt-3 mb-4 text-sm text-pretty text-muted-foreground">
            Выберите, на что копить линки. {WHO_PAYS}
          </p>
          <RewardChoice me={me} />
        </>
      )}
      <Dialog open={choosing} onOpenChange={setChoosing}>
        <DialogContent
          className={cn(
            CITY_COLORS,
            "max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto rounded-4xl p-5 sm:max-w-lg sm:p-7",
          )}
        >
          <DialogTitle className="text-2xl leading-tight font-semibold tracking-tight">
            На что копим?
          </DialogTitle>
          <DialogDescription className="mt-1.5 mb-5 text-pretty">
            {WHO_PAYS}
          </DialogDescription>
          <RewardChoice me={me} onChosen={() => setChoosing(false)} />
        </DialogContent>
      </Dialog>
    </Panel>
  );
}

function Progress({
  goal,
  links,
  waitingFor,
  claiming,
  onClaim,
}: {
  goal: Reward;
  links: number;
  /** The company gives one thing at a time. */
  waitingFor?: string;
  claiming: boolean;
  onClaim: () => void;
}) {
  const missing = missingText(goal, links);
  return (
    <>
      <div className="mt-4 flex items-center gap-4">
        <RewardPicture reward={goal.key} className="size-22 rounded-3xl" />
        <div className="min-w-0">
          <h3 className="text-xl leading-tight font-semibold tracking-tight">
            {goal.name}
          </h3>
          <p className="mt-1 text-sm text-pretty text-muted-foreground">
            {goal.text}
          </p>
        </div>
      </div>
      <div className="mt-4 mb-2 flex items-baseline justify-between gap-3">
        <p className="text-lg font-semibold tabular-nums">
          {links} из {goal.price}
        </p>
        <p className="text-sm font-medium">{missing ?? "Цель достигнута!"}</p>
      </div>
      <Bar
        value={links / goal.price}
        label={`Накоплено: ${goal.name}`}
        className="h-2"
      />
      {missing ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Приход вовремя <Earned>+3</Earned>, задача <Earned>+5</Earned>
        </p>
      ) : (
        <>
          <MainButton
            className="mt-4"
            pending={claiming}
            disabled={waitingFor !== undefined}
            aria-describedby={waitingFor ? "claim-later" : undefined}
            onClick={onClaim}
          >
            <GiftIcon aria-hidden />
            Получить
          </MainButton>
          {waitingFor && (
            <p
              id="claim-later"
              className="mt-2 text-center text-sm text-muted-foreground"
            >
              Сначала дождитесь прошлой цели: {waitingFor}
            </p>
          )}
        </>
      )}
    </>
  );
}

const Earned = ({ children }: { children: string }) => (
  <span className="font-semibold text-foreground">{children}</span>
);

/** A goal that is already asked for or given. */
function Request({
  reward,
  title,
  waiting = false,
  celebrating = false,
  children,
}: {
  reward: string;
  title: string;
  waiting?: boolean;
  celebrating?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      role="status"
      className={cn(
        "relative mt-4 flex items-center gap-3.5 rounded-3xl p-3",
        waiting ? "bg-[#fff4db]" : "bg-[#e3f5ea]",
      )}
    >
      <span className="relative shrink-0">
        {celebrating && <Confetti />}
        <RewardPicture reward={reward} className="relative size-14" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-pretty text-[#4a5468]">{children}</p>
      </div>
      {waiting ? (
        <HourglassIcon
          className="mr-1.5 size-5 shrink-0 text-[#855a00]"
          aria-hidden
        />
      ) : (
        <GiftIcon
          className="mr-1.5 size-5 shrink-0 text-[#11643a]"
          aria-hidden
        />
      )}
    </div>
  );
}
