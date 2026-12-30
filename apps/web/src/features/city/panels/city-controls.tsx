"use client";

import {
  CircleQuestionMarkIcon,
  ExpandIcon,
  type LucideIcon,
  MinusIcon,
  MoonIcon,
  PlusIcon,
  SunIcon,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { SceneControls } from "../scene";
import { TEAM_STATUS } from "../statuses";
import { Dot, FLOATING, POPOVER } from "./look";
import { setNight, useNight } from "./night";

const BUTTON =
  "grid size-11 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-40 aria-expanded:bg-muted";

export function CityControls({
  scene,
  hasTeam,
  className,
}: {
  /** Null until the 3D city is ready. */
  scene: SceneControls | null;
  hasTeam: boolean;
  className?: string;
}) {
  const night = useNight();
  return (
    <fieldset
      aria-label="Вид города"
      className={cn(FLOATING, "flex w-fit rounded-full p-1", className)}
    >
      <ViewButton
        icon={PlusIcon}
        label="Приблизить"
        disabled={!scene}
        onClick={() => scene?.zoomIn()}
      />
      <ViewButton
        icon={MinusIcon}
        label="Отдалить"
        disabled={!scene}
        onClick={() => scene?.zoomOut()}
      />
      <ViewButton
        icon={ExpandIcon}
        label="Весь город"
        disabled={!scene}
        onClick={() => scene?.showAll()}
      />
      <ViewButton
        icon={night ? SunIcon : MoonIcon}
        label={night ? "Включить день" : "Включить ночь"}
        onClick={() => setNight(!night)}
      />
      <Popover>
        <PopoverTrigger
          className={BUTTON}
          aria-label="Как читать город"
          title="Как читать город"
        >
          <CircleQuestionMarkIcon className="size-5" aria-hidden />
        </PopoverTrigger>
        <PopoverContent
          side="top"
          align="end"
          // The window ends where the bar does, 4 px from its last button.
          alignOffset={-4}
          sideOffset={16}
          className={cn(
            POPOVER,
            "max-h-(--available-height) w-[min(23.5rem,calc(100vw-1.5rem))] overflow-y-auto p-5",
          )}
        >
          <Legend hasTeam={hasTeam} />
        </PopoverContent>
      </Popover>
    </fieldset>
  );
}

function ViewButton({
  icon: Icon,
  label,
  ...props
}: {
  icon: LucideIcon;
  label: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={BUTTON}
      aria-label={label}
      title={label}
      {...props}
    >
      <Icon className="size-5" aria-hidden />
    </button>
  );
}

const LEGEND = [
  {
    color: TEAM_STATUS.green.color,
    name: "Зелёный",
    text: "Нет опозданий и просроченных задач",
  },
  {
    color: TEAM_STATUS.yellow.color,
    name: "Жёлтый",
    text: "Сегодня одно опоздание или есть 1–2 просроченные задачи",
  },
  {
    color: TEAM_STATUS.red.color,
    name: "Красный",
    text: "Команде нужна помощь: от 2 опозданий или от 3 просроченных задач",
  },
];

function Legend({ hasTeam }: { hasTeam: boolean }) {
  const rows = hasTeam
    ? [
        {
          color: "var(--brand)",
          name: "Синяя рамка и подпись",
          text: "Здание вашей команды",
        },
        ...LEGEND,
      ]
    : LEGEND;
  return (
    <>
      <PopoverTitle className="text-lg font-semibold tracking-tight">
        Как читать город
      </PopoverTitle>
      <ul className="mt-3 space-y-3">
        {rows.map((row) => (
          <li key={row.name} className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted">
              <Dot color={row.color} className="size-4" />
            </span>
            <span>
              <span className="block text-[0.9375rem] font-medium">
                {row.name}
              </span>
              <span className="text-muted-foreground">{row.text}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 border-t pt-3 text-muted-foreground">
        Отпуск, больничный, удалёнка и согласованный приход позже опозданием не
        считаются. Кто опоздал, город не показывает.
      </p>
    </>
  );
}
