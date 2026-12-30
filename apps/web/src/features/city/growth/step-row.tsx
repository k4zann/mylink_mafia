import { CheckIcon, ClockIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { cityActions, type Skill, useCityAction } from "../api";

type Step = Skill["steps"][number];

export function StepRow({ step, locked }: { step: Step; locked: boolean }) {
  const complete = useCityAction(cityActions.completeStep);
  return (
    <li className="flex min-h-16 items-center gap-3 py-2">
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "font-medium text-pretty wrap-anywhere",
            step.state === "done" && "text-muted-foreground",
          )}
        >
          {step.title}
        </p>
        <p className="text-sm text-muted-foreground">
          {step.note}
          {step.kind === "lesson" && step.state === "open" && (
            <>
              <span aria-hidden> · </span>
              <Link
                href="/learning"
                className="rounded-sm text-[#0068c0] underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
              >
                Открыть уроки
              </Link>
            </>
          )}
        </p>
        {step.state === "waiting" && (
          <p className="mt-1 text-sm font-medium text-[#8f4a00]">
            Ждёт подтверждения
          </p>
        )}
      </div>
      <span className="text-muted-foreground tabular-nums">
        +{step.experience}
        <span className="sr-only"> опыта</span>
      </span>
      {step.state === "open" ? (
        <Button
          variant="brand"
          className="size-11 rounded-full p-0 text-white disabled:bg-[#dfe7f1] disabled:text-muted-foreground disabled:opacity-100"
          aria-label={`Отметить выполненным: ${step.title}`}
          title="Отметить выполненным"
          disabled={locked || complete.isPending}
          onClick={() => complete.mutate(step.key)}
        >
          <PlusIcon className="size-5" aria-hidden />
        </Button>
      ) : (
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-muted text-foreground duration-300 animate-in zoom-in-75 motion-reduce:animate-none">
          {step.state === "done" ? (
            <CheckIcon className="size-5" aria-hidden />
          ) : (
            <ClockIcon className="size-5" aria-hidden />
          )}
          {step.state === "done" && <span className="sr-only">Выполнено</span>}
        </span>
      )}
    </li>
  );
}
