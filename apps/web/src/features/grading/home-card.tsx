"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowUpRightIcon, TrendingUpIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Bar, Links, MAIN_BUTTON, Panel, WAITING_BADGE } from "./look";
import { myGradingQuery } from "./queries";

/** The grade and the way to the next one, on the home page. Opens the progress page. */
export function GradingCard() {
  const { data } = useQuery(myGradingQuery);
  if (!data) return null; // the page above shows its own loading and errors
  const { progress, note, can_review } = data;
  if (!progress && !can_review) return null;
  return (
    <Panel aria-labelledby="grading" className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between gap-3">
        <h2 id="grading" className="flex items-center gap-3 font-semibold">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand/10 text-[#0072d1]">
            <TrendingUpIcon className="size-5" aria-hidden />
          </span>
          Мой грейд
        </h2>
        <Link
          href="/growth"
          className={cn(
            buttonVariants({ variant: "brand" }),
            MAIN_BUTTON,
            "px-4",
          )}
        >
          {progress ? "Открыть" : "Команда"}
          <ArrowUpRightIcon data-icon="inline-end" aria-hidden />
        </Link>
      </div>
      {progress ? (
        <>
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
            <p className="text-2xl font-semibold tracking-tight wrap-anywhere">
              {progress.grade.name}
            </p>
            <p className="text-sm text-muted-foreground">
              {progress.next_grade ? (
                <>
                  До «{progress.next_grade.name}»:{" "}
                  <span className="font-medium text-foreground tabular-nums">
                    {progress.required_done} из {progress.required_total}
                  </span>
                </>
              ) : (
                "Максимальный грейд"
              )}
            </p>
          </div>
          {progress.next_grade && (
            <Bar
              done={progress.required_done}
              total={progress.required_total}
              label={`До грейда ${progress.next_grade.name}`}
            />
          )}
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <p className="flex h-9 items-center gap-2 rounded-full bg-muted px-3.5">
              <Links amount={progress.earned} className="font-semibold" />
              за рост
            </p>
            {progress.waiting > 0 && (
              <span className={WAITING_BADGE}>
                На проверке: {progress.waiting}
              </span>
            )}
          </div>
        </>
      ) : (
        <p className="text-sm text-pretty text-muted-foreground">
          {note}. Планы и задачи вашей команды открываются отсюда.
        </p>
      )}
    </Panel>
  );
}
