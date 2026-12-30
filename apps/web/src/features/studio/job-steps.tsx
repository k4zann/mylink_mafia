import {
  CircleCheckIcon,
  CircleDashedIcon,
  CircleXIcon,
  type LucideIcon,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { isActive, type Job, type StepState, stepStates } from "./jobs";

const STATES: Record<StepState, { label: string; icon: LucideIcon }> = {
  done: { label: "готово", icon: CircleCheckIcon },
  current: { label: "выполняется", icon: CircleDashedIcon },
  failed: { label: "ошибка", icon: CircleXIcon },
  waiting: { label: "ожидает", icon: CircleDashedIcon },
};

export function JobSteps({ job }: { job: Job }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Создание видео</h2>
        </CardTitle>
        {isActive(job) && (
          <CardDescription>
            Обычно это занимает около 4 минут. Страницу можно закрыть: работа
            продолжится.
          </CardDescription>
        )}
      </CardHeader>
      <CardContent>
        <ol className="flex flex-col gap-3">
          {stepStates(job).map(({ step, label, state }) => {
            const { label: stateLabel, icon: Icon } = STATES[state];
            return (
              <li
                key={step}
                className="flex items-center gap-2"
                aria-current={state === "current" ? "step" : undefined}
              >
                {state === "current" ? (
                  <Spinner aria-hidden />
                ) : (
                  <Icon className="size-4 shrink-0" aria-hidden />
                )}
                <span className="flex-1">{label}</span>
                <span className="text-muted-foreground">{stateLabel}</span>
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}
