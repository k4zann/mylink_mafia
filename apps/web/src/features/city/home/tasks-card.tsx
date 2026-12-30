"use client";

import {
  CalendarIcon,
  CheckIcon,
  FileTextIcon,
  GraduationCapIcon,
  type LucideIcon,
  PaletteIcon,
  PartyPopperIcon,
  PlaneIcon,
  ScrollTextIcon,
} from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { cityActions, type Task, useCityAction } from "../api";
import { dueText } from "./dates";
import { MAIN_BUTTON, Panel } from "./parts";

/** Pictures for the kinds in the sample data; any other kind is a document. */
const KIND_ICONS: Record<string, LucideIcon> = {
  Макеты: PaletteIcon,
  Отпуск: PlaneIcon,
  Приказ: ScrollTextIcon,
  Обучение: GraduationCapIcon,
};

export function TasksCard({
  tasks,
  className,
}: {
  tasks: Task[];
  className?: string;
}) {
  const open = tasks.filter((task) => !task.completed);
  const completed = tasks.filter((task) => task.completed);
  const complete = useCityAction(cityActions.completeTask);
  const heading = useRef<HTMLHeadingElement>(null);

  // The pressed button disappears with its task, so the focus needs a new place.
  const onComplete = (task: Task) =>
    complete.mutate(task.id, { onSuccess: () => heading.current?.focus() });

  return (
    <Panel aria-labelledby="tasks" className={className}>
      <h2
        id="tasks"
        ref={heading}
        tabIndex={-1}
        className="font-semibold outline-none"
      >
        Мои задачи
      </h2>
      <Tabs defaultValue="open" className="mt-3 gap-4">
        <TabsList
          aria-label="Мои задачи"
          className="w-full rounded-full p-1 group-data-horizontal/tabs:h-11"
        >
          <TaskTab value="open" label="К выполнению" count={open.length} />
          <TaskTab
            value="completed"
            label="Завершённые"
            count={completed.length}
          />
        </TabsList>
        <TabsContent value="open">
          {open.length > 0 ? (
            <TaskList
              tasks={open}
              busy={complete.isPending}
              onComplete={onComplete}
            />
          ) : (
            <NoTasks
              icon={completed.length > 0 ? PartyPopperIcon : FileTextIcon}
              title={
                completed.length > 0 ? "Все задачи выполнены" : "Задач пока нет"
              }
            >
              Новые появятся здесь.
            </NoTasks>
          )}
        </TabsContent>
        <TabsContent value="completed">
          {completed.length > 0 ? (
            <TaskList tasks={completed} />
          ) : (
            <NoTasks icon={CheckIcon} title="Пока ничего не завершено">
              Выполненные задачи появятся здесь.
            </NoTasks>
          )}
        </TabsContent>
      </Tabs>
    </Panel>
  );
}

function TaskTab({
  value,
  label,
  count,
}: {
  value: string;
  label: string;
  count: number;
}) {
  return (
    <TabsTrigger
      value={value}
      className="gap-2 rounded-full data-active:bg-card"
    >
      {label}
      <span className="min-w-5 rounded-full bg-foreground/8 px-1.5 text-xs/5 tabular-nums">
        {count}
      </span>
    </TabsTrigger>
  );
}

type TaskActions = { busy?: boolean; onComplete?: (task: Task) => void };

function TaskList({ tasks, ...actions }: { tasks: Task[] } & TaskActions) {
  return (
    <ul className="grid gap-2.5">
      {tasks.map((task) => (
        <li key={task.id}>
          <TaskCard task={task} {...actions} />
        </li>
      ))}
    </ul>
  );
}

function TaskCard({ task, busy, onComplete }: { task: Task } & TaskActions) {
  const Icon = task.completed
    ? CheckIcon
    : (KIND_ICONS[task.kind] ?? FileTextIcon);
  return (
    <article className="flex gap-3.5 rounded-2xl border p-3.5 animate-in fade-in-0 motion-reduce:animate-none">
      <span
        className={
          task.completed
            ? "grid size-11 shrink-0 place-items-center rounded-full bg-[#e3f5ea] text-[#0d6b39]"
            : "grid size-11 shrink-0 place-items-center rounded-full bg-muted"
        }
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">{task.kind}</p>
        <h3 className="mt-0.5 leading-snug font-medium wrap-anywhere">
          {task.title}
        </h3>
        <p className="mt-0.5 text-sm text-muted-foreground wrap-anywhere">
          {task.detail}
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          {task.completed ? (
            <p className="text-sm font-medium text-[#0d6b39]">Выполнено</p>
          ) : (
            <>
              <DueDate task={task} />
              <Button
                variant={task.overdue_days > 0 ? "brand" : "secondary"}
                className={cn(
                  "h-11 rounded-full px-5 max-sm:w-full sm:h-10 sm:px-4",
                  task.overdue_days > 0 && MAIN_BUTTON,
                )}
                aria-label={`${task.action}: ${task.title}`}
                disabled={busy}
                onClick={() => onComplete?.(task)}
              >
                {task.action}
              </Button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

function DueDate({ task }: { task: Task }) {
  return (
    <p
      className={
        task.overdue_days > 0
          ? "flex items-center gap-1.5 rounded-full bg-[#fdeaea] px-2.5 py-1.5 text-xs font-medium text-[#b3201b]"
          : "flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs text-muted-foreground"
      }
    >
      <CalendarIcon className="size-3.5" aria-hidden />
      {dueText(task)}
    </p>
  );
}

function NoTasks({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center py-12 text-center">
      <span className="mb-3 grid size-12 place-items-center rounded-full bg-muted">
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="font-medium">{title}</p>
      <p className="text-sm text-muted-foreground">{children}</p>
    </div>
  );
}
