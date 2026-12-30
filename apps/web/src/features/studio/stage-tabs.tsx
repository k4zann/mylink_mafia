import { CheckIcon, XIcon } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import {
  canOpen,
  type JobDetail,
  STAGE_NAMES,
  STAGES,
  type Stage,
  type StageState,
  stageState,
} from "./jobs";

const STATE_NAMES: Record<StageState, string> = {
  done: "готово",
  current: "ждёт вас",
  working: "в работе",
  failed: "ошибка",
  waiting: "ещё не начато",
};

export function StageTabs({
  job,
  shown,
  onOpen,
}: {
  job: JobDetail;
  shown: Stage;
  onOpen: (stage: Stage) => void;
}) {
  return (
    <nav aria-label="Этапы видео">
      <ol className="grid grid-cols-4 gap-1 rounded-xl bg-muted p-1">
        {STAGES.map((stage, index) => {
          const state = stageState(job, stage);
          return (
            <li key={stage}>
              <button
                type="button"
                disabled={!canOpen(job, stage)}
                aria-current={stage === shown ? "step" : undefined}
                onClick={() => onOpen(stage)}
                className="flex min-h-11 w-full flex-col items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-[current=step]:bg-background aria-[current=step]:text-foreground aria-[current=step]:shadow-sm sm:flex-row sm:gap-2 sm:text-sm"
              >
                <StateMark state={state} number={index + 1} />
                {STAGE_NAMES[stage]}
                <span className="sr-only">, {STATE_NAMES[state]}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function StateMark({ state, number }: { state: StageState; number: number }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-5 shrink-0 items-center justify-center rounded-full border text-xs tabular-nums [&_svg]:size-3",
        state === "done" &&
          "border-transparent bg-primary text-primary-foreground",
        state === "current" &&
          "border-transparent bg-brand text-brand-foreground",
        state === "failed" && "border-destructive text-destructive",
        state === "working" && "border-transparent",
      )}
    >
      {state === "done" && <CheckIcon />}
      {state === "failed" && <XIcon />}
      {state === "working" && <Spinner className="size-4!" />}
      {(state === "current" || state === "waiting") && number}
    </span>
  );
}
