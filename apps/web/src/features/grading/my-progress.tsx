"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRightIcon, ListChecksIcon, UsersRoundIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { FormError } from "@/features/auth/form";
import { GradingQuery } from "./grading-query";
import { Links, Panel, PILL } from "./look";
import { GradeProgress, Tasks } from "./progress-view";
import { myGradingQuery, type Task, useSubmitTask } from "./queries";

export function MyProgress({ admin }: { admin: boolean }) {
  return (
    <GradingQuery query={useQuery(myGradingQuery)}>
      {({ progress, note, can_review }) => (
        <>
          {progress ? (
            <>
              <Panel className="flex flex-col gap-4 sm:p-6">
                <p className="text-sm text-muted-foreground">
                  {progress.user.position} · {progress.user.team}
                </p>
                <GradeProgress progress={progress} />
                <p className="flex items-center justify-between gap-3 border-t pt-4 text-sm">
                  <span className="text-muted-foreground">
                    Заработано за рост. Потратить линки можно в MyCity
                  </span>
                  <Links amount={progress.earned} className="text-base" />
                </p>
              </Panel>
              <Tasks
                progress={progress}
                actions={(task) =>
                  task.status === "open" && <Submit task={task} />
                }
              />
            </>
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

function Submit({ task }: { task: Task }) {
  const [open, setOpen] = useState(false);
  const [comment, setComment] = useState("");
  const submit = useSubmitTask(task.id);

  if (!open)
    return (
      <Button className={`${PILL} sm:self-start`} onClick={() => setOpen(true)}>
        Отправить на проверку
      </Button>
    );
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        submit.mutate(comment);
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
      <div className="flex gap-2">
        <Button type="submit" className={PILL} disabled={submit.isPending}>
          {submit.isPending && <Spinner data-icon="inline-start" aria-hidden />}
          Отправить
        </Button>
        <Button
          variant="ghost"
          className={PILL}
          disabled={submit.isPending}
          onClick={() => setOpen(false)}
        >
          Отмена
        </Button>
      </div>
    </form>
  );
}
