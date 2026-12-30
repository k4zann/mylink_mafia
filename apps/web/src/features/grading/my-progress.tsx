"use client";

import { Tabs } from "@base-ui/react/tabs";
import { useQuery } from "@tanstack/react-query";
import {
  CheckIcon,
  ChevronRightIcon,
  ClockIcon,
  ListChecksIcon,
  PlusIcon,
  UsersRoundIcon,
  XIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { FormError } from "@/features/auth/form";
import { cn } from "@/lib/utils";
import { GradingQuery } from "./grading-query";
import { TYPES } from "./labels";
import { Links, Panel, PILL, PLAIN_BADGE, READY_BADGE } from "./look";
import {
  myGradingQuery,
  type Progress,
  type Task,
  useSubmitTask,
} from "./queries";

export function MyProgress({ admin }: { admin: boolean }) {
  return (
    <GradingQuery query={useQuery(myGradingQuery)}>
      {({ progress, note, can_review }) => (
        <>
          {progress ? (
            <Plan progress={progress} />
          ) : (
            <Panel className="py-12 text-center text-balance sm:py-12">
              <h2 className="text-lg font-semibold">Грейдов пока нет</h2>
              <p className="mt-1 text-sm text-muted-foreground">{note}</p>
            </Panel>
          )}
          {can_review && (
            <nav aria-label="Для руководителя" className="grid gap-3">
              <PageLink
                href="/growth/team"
                icon={UsersRoundIcon}
                title="Команда"
                text="Планы, проверка задач и подтверждение грейдов"
              />
              {admin && (
                <PageLink
                  href="/growth/ladders"
                  icon={ListChecksIcon}
                  title="Лестницы грейдов"
                  text="Грейды должностей и задачи для каждого"
                />
              )}
            </nav>
          )}
        </>
      )}
    </GradingQuery>
  );
}

type Group = {
  key: "required" | "extra";
  name: string;
  description: string;
  heading: string;
  empty: string;
  tasks: Task[];
};

/** The grade on top, then the two kinds of tasks as cards. Choosing one shows its tasks. */
function Plan({ progress }: { progress: Progress }) {
  const { grade, next_grade, tasks } = progress;
  const groups: Group[] = [
    {
      key: "extra",
      name: "Дополнительно",
      description: "Только линки, грейд не двигают",
      heading: "Дополнительные задачи",
      empty: "Дополнительных задач пока нет.",
      tasks: tasks.filter((task) => !task.required),
    },
  ];
  if (next_grade)
    groups.unshift({
      key: "required",
      name: `До «${next_grade.name}»`,
      description: "Обязательные задачи",
      heading: `Как вырасти до «${next_grade.name}»`,
      empty: "Обязательных задач пока нет. Их добавит руководитель.",
      tasks: tasks.filter((task) => task.required),
    });

  return (
    <Panel className="sm:p-7" aria-label="Грейд и задачи">
      <div className="mb-5 flex items-end justify-between gap-3">
        <p>
          <span className="block text-sm text-muted-foreground">
            {progress.user.position} · {progress.user.team}
          </span>
          <span className="block text-3xl font-semibold tracking-tight wrap-anywhere sm:text-4xl">
            {grade.name}
          </span>
        </p>
        <Links amount={progress.earned} className="text-base" />
      </div>
      <div className="mb-5 flex flex-wrap gap-2 empty:hidden">
        {!next_grade && <span className={PLAIN_BADGE}>Максимальный грейд</span>}
        {progress.ready && (
          <span className={READY_BADGE}>
            Готов к следующему грейду: ждёт подтверждения руководителя
          </span>
        )}
      </div>
      <Tabs.Root defaultValue={groups[0].key}>
        <Tabs.List
          aria-label="Задачи"
          className="grid grid-cols-2 gap-2 sm:gap-2.5"
        >
          {groups.map((group) => (
            <GroupCard key={group.key} group={group} />
          ))}
        </Tabs.List>
        {groups.map((group) => (
          <Tabs.Panel
            key={group.key}
            value={group.key}
            className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring"
          >
            <h2 className="mt-6 text-xl font-medium tracking-tight">
              {group.heading}
            </h2>
            <p className="mt-1 mb-3 text-sm text-muted-foreground">
              Задачи ставят руководитель и HR
            </p>
            {group.tasks.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">
                {group.empty}
              </p>
            ) : (
              <ul>
                {group.tasks.map((task) => (
                  <TaskRow key={task.id} task={task} />
                ))}
              </ul>
            )}
          </Tabs.Panel>
        ))}
      </Tabs.Root>
      <p className="mt-5 text-xs/relaxed text-pretty text-muted-foreground sm:text-sm/relaxed">
        Линки приходят, когда руководитель принимает задачу. Потратить их можно
        в MyCity.
      </p>
    </Panel>
  );
}

function GroupCard({ group }: { group: Group }) {
  const done = group.tasks.filter((task) => task.status === "approved").length;
  const total = group.tasks.length;
  return (
    <Tabs.Tab
      value={group.key}
      className="group flex min-w-0 flex-col rounded-3xl bg-muted p-3.5 text-left outline-none not-data-active:hover:bg-[#e5ebf4] focus-visible:ring-3 focus-visible:ring-ring data-active:bg-primary data-active:text-primary-foreground sm:p-5"
    >
      <span className="flex w-full items-start justify-between gap-2">
        <span className="min-w-0 text-sm/6 font-medium wrap-anywhere sm:text-base/6">
          {group.name}
        </span>
        <span className="shrink-0 text-xl/6 font-medium tabular-nums sm:text-2xl/6">
          {done}
          <span className="text-sm font-normal opacity-70"> из {total}</span>
        </span>
      </span>
      <span className="mt-0.5 mb-3 block text-xs text-muted-foreground group-data-active:text-primary-foreground/70 sm:text-sm">
        {group.description}
      </span>
      <span
        role="progressbar"
        aria-label={group.name}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        className="mt-auto block h-2 w-full overflow-hidden rounded-full bg-[#d3dceb] group-data-active:bg-primary-foreground/20"
      >
        <span
          className="block h-full rounded-full bg-brand transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${total ? (done / total) * 100 : 0}%` }}
        />
      </span>
    </Tabs.Tab>
  );
}

/** The round button opens a place for a comment; the task then waits for the lead. */
function TaskRow({ task }: { task: Task }) {
  const [open, setOpen] = useState(false);
  const [comment, setComment] = useState("");
  const submit = useSubmitTask(task.id);

  return (
    <li className="py-2">
      <div className="flex min-h-16 items-center gap-3">
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "font-medium text-pretty wrap-anywhere",
              task.status === "approved" && "text-muted-foreground",
            )}
          >
            {task.title}
          </p>
          <p className="text-sm wrap-anywhere text-muted-foreground">
            {TYPES[task.type]}
            {task.description && ` · ${task.description}`}
          </p>
          {task.status === "submitted" && (
            <p className="mt-1 text-sm font-medium text-[#8f4a00]">
              Ждёт подтверждения
            </p>
          )}
          {task.status === "open" && task.review_comment && (
            <p className="mt-1 text-sm font-medium wrap-anywhere text-[#8f4a00]">
              Возвращена: {task.review_comment}
            </p>
          )}
        </div>
        <Links
          amount={`+${task.links}`}
          className="font-normal text-muted-foreground"
        />
        {task.status === "open" ? (
          <Button
            variant={open ? "secondary" : "brand"}
            className={cn("size-11 rounded-full p-0", !open && "text-white")}
            aria-expanded={open}
            aria-label={
              open ? "Отмена" : `Отправить на проверку: ${task.title}`
            }
            title={open ? "Отмена" : "Отправить на проверку"}
            disabled={submit.isPending}
            onClick={() => setOpen(!open)}
          >
            {open ? (
              <XIcon className="size-5" aria-hidden />
            ) : (
              <PlusIcon className="size-5" aria-hidden />
            )}
          </Button>
        ) : (
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-muted text-foreground duration-300 animate-in zoom-in-75 motion-reduce:animate-none">
            {task.status === "approved" ? (
              <CheckIcon className="size-5" aria-hidden />
            ) : (
              <ClockIcon className="size-5" aria-hidden />
            )}
            {task.status === "approved" && (
              <span className="sr-only">Принята</span>
            )}
          </span>
        )}
      </div>
      {open && task.status === "open" && (
        <form
          className="mt-2 mb-3 flex flex-col gap-3 rounded-3xl bg-muted p-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit.mutate(comment, { onSuccess: () => setOpen(false) });
          }}
        >
          <FormError error={submit.error} />
          <Textarea
            aria-label="Комментарий для руководителя"
            placeholder="Что сделано (необязательно)"
            className="bg-card"
            maxLength={2000}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
          />
          <Button
            type="submit"
            variant="brand"
            className={`${PILL} font-bold text-white sm:self-start`}
            disabled={submit.isPending}
          >
            {submit.isPending && (
              <Spinner data-icon="inline-start" aria-hidden />
            )}
            Отправить на проверку
          </Button>
        </form>
      )}
    </li>
  );
}

function PageLink({
  href,
  icon: Icon,
  title,
  text,
}: {
  href: "/growth/team" | "/growth/ladders";
  icon: typeof UsersRoundIcon;
  title: string;
  text: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-3xl bg-card p-4 outline-none hover:bg-card/70 focus-visible:ring-3 focus-visible:ring-ring sm:p-5"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand/10 text-[#0072d1]">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm text-muted-foreground">{text}</span>
      </span>
      <ChevronRightIcon className="size-4 text-muted-foreground" aria-hidden />
    </Link>
  );
}
