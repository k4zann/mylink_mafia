"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { FormError } from "@/features/auth/form";
import { Drafts } from "./drafts";
import { GradingQuery } from "./grading-query";
import { GRADE_LINKS } from "./labels";
import { Links, Panel, PILL } from "./look";
import { GradeProgress, Tasks } from "./progress-view";
import {
  ladderQuery,
  type PlanTask,
  type Progress,
  personQuery,
  type Task,
  useAddTask,
  useApproveTask,
  useConfirmGrade,
  useDeleteTask,
  useDraftTasks,
  useEditTask,
  useReturnTask,
  useSetGrade,
} from "./queries";
import { EMPTY_TASK, TaskForm } from "./task-form";

export function PersonPage({
  userId,
  admin,
}: {
  userId: number;
  admin: boolean;
}) {
  return (
    <GradingQuery query={useQuery(personQuery(userId))}>
      {(progress) => (
        <>
          <Panel className="flex flex-col gap-4 sm:p-6">
            <div>
              <h1 className="text-xl font-semibold wrap-anywhere">
                {progress.user.name}
              </h1>
              <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
                {progress.user.position} · {progress.user.team} ·
                <Links amount={progress.earned} /> за рост
              </p>
            </div>
            <GradeProgress progress={progress} />
            {progress.ready && <ConfirmGrade progress={progress} />}
            {admin && <SetGrade progress={progress} />}
          </Panel>
          <Tasks
            progress={progress}
            actions={(task) => (
              <Review task={task} nextGrade={progress.next_grade?.name} />
            )}
          />
          <NewTasks userId={userId} nextGrade={progress.next_grade?.name} />
        </>
      )}
    </GradingQuery>
  );
}

function ConfirmGrade({ progress }: { progress: Progress }) {
  const confirm = useConfirmGrade(progress.user.id);
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-[#e3f5ea] p-4 text-[#0d4a28]">
      <p className="text-sm text-pretty">
        Все обязательные задачи приняты. Подтвердите грейд «
        {progress.next_grade?.name}»: сотрудник получит {GRADE_LINKS} линков, и
        столько же получит команда.
      </p>
      <FormError error={confirm.error} />
      <Button
        className={`${PILL} sm:self-start`}
        disabled={confirm.isPending}
        onClick={() => confirm.mutate()}
      >
        {confirm.isPending && <Spinner data-icon="inline-start" aria-hidden />}
        Подтвердить грейд
      </Button>
    </div>
  );
}

/** Only an admin: any grade of the position, without links. */
function SetGrade({ progress }: { progress: Progress }) {
  const ladder = useQuery(ladderQuery(progress.user.position_id));
  const set = useSetGrade(progress.user.id);
  const [gradeId, setGradeId] = useState(progress.grade.id);
  if (!ladder.data) return null;
  return (
    <form
      className="flex flex-col gap-3 border-t pt-4"
      onSubmit={(event) => {
        event.preventDefault();
        set.mutate(gradeId);
      }}
    >
      <label htmlFor="set-grade" className="text-sm font-medium">
        Назначить грейд напрямую
      </label>
      <p className="text-sm text-pretty text-muted-foreground">
        Линки не начисляются. Непринятые обязательные задачи заменятся задачами
        следующего грейда; дополнительные останутся.
      </p>
      <FormError error={set.error} />
      <div className="flex flex-wrap gap-2">
        <NativeSelect
          id="set-grade"
          className="min-w-48 flex-1 sm:flex-none [&>select]:h-11 [&>select]:rounded-full"
          value={gradeId}
          onChange={(event) => setGradeId(Number(event.target.value))}
        >
          {ladder.data.grades.map((grade) => (
            <NativeSelectOption key={grade.id} value={grade.id}>
              {grade.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button
          type="submit"
          variant="secondary"
          className={PILL}
          disabled={set.isPending || gradeId === progress.grade.id}
        >
          Назначить
        </Button>
      </div>
    </form>
  );
}

function Review({ task, nextGrade }: { task: Task; nextGrade?: string }) {
  const [mode, setMode] = useState<"view" | "return" | "edit">("view");
  const [comment, setComment] = useState("");
  const [form, setForm] = useState<PlanTask>(task);
  const approve = useApproveTask(task.id);
  const sendBack = useReturnTask(task.id);
  const edit = useEditTask(task.id);
  const remove = useDeleteTask(task.id);
  const busy = approve.isPending || sendBack.isPending || remove.isPending;

  if (task.status === "approved") return null;
  if (mode === "edit")
    return (
      <div className="rounded-2xl bg-card p-4">
        <TaskForm
          value={form}
          onChange={setForm}
          error={edit.error}
          pending={edit.isPending}
          submitLabel="Сохранить"
          nextGrade={nextGrade}
          onCancel={() => setMode("view")}
          onSubmit={() =>
            edit.mutate(form, { onSuccess: () => setMode("view") })
          }
        />
      </div>
    );
  if (mode === "return")
    return (
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (comment.trim()) sendBack.mutate(comment);
        }}
      >
        <FormError error={sendBack.error} />
        <Textarea
          aria-label="Что нужно доделать"
          placeholder="Что нужно доделать"
          className="bg-card"
          required
          maxLength={2000}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" className={PILL} disabled={busy}>
            Вернуть
          </Button>
          <Button
            variant="ghost"
            className={PILL}
            disabled={busy}
            onClick={() => setMode("view")}
          >
            Отмена
          </Button>
        </div>
      </form>
    );
  return (
    <>
      <FormError error={approve.error ?? remove.error} />
      <div className="flex flex-wrap gap-2">
        {task.status === "submitted" ? (
          <>
            <Button
              className={PILL}
              disabled={busy}
              onClick={() => approve.mutate()}
            >
              {approve.isPending && (
                <Spinner data-icon="inline-start" aria-hidden />
              )}
              Принять
            </Button>
            <Button
              variant="secondary"
              className={`${PILL} bg-card`}
              disabled={busy}
              onClick={() => setMode("return")}
            >
              Вернуть на доработку
            </Button>
          </>
        ) : (
          <Button
            variant="secondary"
            className={`${PILL} bg-card`}
            disabled={busy}
            onClick={() => {
              setForm(task);
              setMode("edit");
            }}
          >
            Изменить
          </Button>
        )}
        <Button
          variant="ghost"
          className={PILL}
          disabled={busy}
          onClick={() => remove.mutate()}
        >
          Удалить
        </Button>
      </div>
    </>
  );
}

/** The form for a new task, and Claude's drafts that can fill it. */
function NewTasks({
  userId,
  nextGrade,
}: {
  userId: number;
  nextGrade?: string;
}) {
  const [form, setForm] = useState<PlanTask>(EMPTY_TASK);
  const add = useAddTask(userId);
  const ask = useDraftTasks(userId);
  return (
    <Panel className="flex flex-col gap-6">
      <h2 className="font-semibold">Новая задача</h2>
      <TaskForm
        value={form}
        onChange={setForm}
        error={add.error}
        pending={add.isPending}
        nextGrade={nextGrade}
        onSubmit={() =>
          add.mutate(form, { onSuccess: () => setForm(EMPTY_TASK) })
        }
      />
      <div className="border-t pt-6">
        <Drafts
          ask={ask}
          note="Claude предложит идеи. Сотрудник увидит только то, что вы добавите."
          adding={add.isPending}
          onAdd={(draft, done) =>
            add.mutate(
              { ...draft, required: form.required },
              { onSuccess: done },
            )
          }
          onEdit={(draft) => setForm({ ...draft, required: form.required })}
        />
      </div>
    </Panel>
  );
}
