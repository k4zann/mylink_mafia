import type { LucideIcon } from "lucide-react";
import { CheckIcon, ClockIcon, LogInIcon, LogOutIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { cityActions, type Me, useCityAction } from "../api";
import { formatTime, formatToday } from "./dates";
import { MAIN_BUTTON, Panel, PanelTitle } from "./parts";

export function AttendanceCard({
  attendance,
  now,
}: {
  attendance: Me["attendance"];
  now: string;
}) {
  const checkIn = useCityAction(cityActions.checkIn);
  const checkOut = useCityAction(cityActions.checkOut);
  const { expected_at, check_in, check_out } = attendance;

  return (
    <Panel aria-labelledby="attendance" className="flex flex-col gap-3.5">
      <PanelTitle id="attendance" icon={ClockIcon}>
        График работы
      </PanelTitle>
      <div className="flex items-end justify-between gap-2 text-sm text-muted-foreground">
        <p>
          <span className="block">{formatToday(now)}</span>
          {expected_at
            ? `Смена с ${formatTime(expected_at)}`
            : "Свободный график"}
        </p>
        {check_in && <Punctuality late={attendance.late} />}
      </div>
      <dl className="grid flex-1 grid-cols-2 gap-2">
        <Moment icon={LogInIcon} label="Приход" moment={check_in} />
        <Moment icon={LogOutIcon} label="Уход" moment={check_out} />
      </dl>
      {check_out ? (
        <p className="flex h-11 items-center justify-center gap-2 text-sm text-muted-foreground">
          <CheckIcon className="size-4" aria-hidden />
          Рабочий день закончен
        </p>
      ) : check_in ? (
        <Button
          variant="secondary"
          className="h-11 rounded-full"
          disabled={checkOut.isPending}
          onClick={() => checkOut.mutate(undefined)}
        >
          Отметить уход
        </Button>
      ) : (
        <Button
          variant="brand"
          className={cn(MAIN_BUTTON, "h-11")}
          disabled={checkIn.isPending}
          onClick={() => checkIn.mutate(undefined)}
        >
          Отметить приход
        </Button>
      )}
    </Panel>
  );
}

/** Only the person sees this. */
function Punctuality({ late }: { late: boolean }) {
  return late ? (
    <span className="rounded-full bg-[#fdeee0] px-2.5 py-1 text-xs font-medium text-[#8f4a00]">
      Опоздание
    </span>
  ) : (
    <span className="rounded-full bg-[#e3f5ea] px-2.5 py-1 text-xs font-medium text-[#0d6b39]">
      Вовремя
    </span>
  );
}

function Moment({
  icon: Icon,
  label,
  moment,
}: {
  icon: LucideIcon;
  label: string;
  moment: string | null;
}) {
  return (
    <div className="flex min-h-12 items-center justify-center gap-2.5 rounded-2xl bg-muted">
      <dt>
        <Icon className="size-4 text-muted-foreground" aria-hidden />
        <span className="sr-only">{label}</span>
      </dt>
      <dd className="font-medium tabular-nums">
        {moment ? (
          formatTime(moment)
        ) : (
          <span className="text-muted-foreground">
            <span aria-hidden>--:--</span>
            <span className="sr-only">нет отметки</span>
          </span>
        )}
      </dd>
    </div>
  );
}
