"use client";

import { SlidersHorizontalIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { type City, cityActions, type DemoAction, useCityAction } from "../api";
import { FLOATING, POPOVER } from "./look";
import { useGoTo } from "./navigation";
import { forgetNewsClosed } from "./news-day";

const BUTTON = "h-10 w-full rounded-full text-[0.9375rem]";

/** The presenter's controls. The API answers only when the demo mode is on. */
export function DemoControls({
  city,
  className,
}: {
  city: City;
  className?: string;
}) {
  const goTo = useGoTo();
  const demo = useCityAction(cityActions.demo);
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const [teamId, setTeamId] = useState(city.teams[0]?.id);

  function run(action: DemoAction, after?: () => void) {
    const needsTeam = action === "late" || action === "overdue";
    demo.mutate(
      { action, teamId: needsTeam ? teamId : undefined },
      { onSuccess: after },
    );
  }

  return (
    <Popover
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        setAsking(false);
      }}
    >
      <PopoverTrigger
        className={cn(
          FLOATING,
          "flex h-13 items-center gap-2.5 rounded-full px-4 font-medium outline-none hover:bg-card focus-visible:ring-3 focus-visible:ring-ring max-lg:w-13 max-lg:justify-center max-lg:px-0",
          className,
        )}
      >
        <SlidersHorizontalIcon className="size-5" aria-hidden />
        <span className="max-lg:sr-only">Управление показом</span>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        sideOffset={12}
        className={cn(
          POPOVER,
          "max-h-(--available-height) w-[328px] gap-4 overflow-y-auto p-5",
        )}
      >
        <PopoverTitle className="text-lg font-semibold tracking-tight">
          Управление показом
        </PopoverTitle>
        <div className="space-y-2">
          <Button
            variant="secondary"
            className={BUTTON}
            disabled={demo.isPending}
            onClick={() =>
              city.celebration
                ? run("end-celebration")
                : run("celebrate", () => setOpen(false))
            }
          >
            {city.celebration ? "Закончить праздник" : "Начать праздник"}
          </Button>
          <Button
            variant="secondary"
            className={BUTTON}
            disabled={demo.isPending}
            onClick={() => run("next-day")}
          >
            Следующий рабочий день
          </Button>
        </div>
        <fieldset className="space-y-2 border-t pt-4">
          <legend className="sr-only">Событие в команде</legend>
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="demo-team" className="text-muted-foreground">
              Команда
            </label>
            <NativeSelect
              id="demo-team"
              value={teamId}
              onChange={(event) => setTeamId(Number(event.target.value))}
              className="w-44"
            >
              {city.teams.map((team) => (
                <NativeSelectOption key={team.id} value={team.id}>
                  {team.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="secondary"
              className={BUTTON}
              disabled={demo.isPending}
              onClick={() => run("late")}
            >
              Опоздание
            </Button>
            <Button
              variant="secondary"
              className={BUTTON}
              disabled={demo.isPending}
              onClick={() => run("overdue")}
            >
              Просрочка
            </Button>
          </div>
        </fieldset>
        <div className="border-t pt-4">
          {asking ? (
            <div className="space-y-3">
              <p>
                Город вернётся к началу показа. Всё, что вы сделали, пропадёт.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="destructive"
                  className={BUTTON}
                  disabled={demo.isPending}
                  onClick={() =>
                    run("reset", () => {
                      forgetNewsClosed(city.viewer_id);
                      setOpen(false);
                      setAsking(false);
                      goTo("/city", { replace: true });
                    })
                  }
                >
                  Да, сбросить
                </Button>
                <Button
                  variant="secondary"
                  className={BUTTON}
                  disabled={demo.isPending}
                  onClick={() => setAsking(false)}
                >
                  Отмена
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="outline"
              className={BUTTON}
              disabled={demo.isPending}
              onClick={() => setAsking(true)}
            >
              Начать сначала
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
