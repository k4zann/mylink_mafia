"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { FormError } from "@/features/auth/form";
import { Drafts } from "./drafts";
import { GradingQuery } from "./grading-query";
import { TYPES } from "./labels";
import { Links, Panel, PILL, PLAIN_BADGE } from "./look";
import {
  type GradeTask,
  type LadderGrade,
  ladderQuery,
  positionsQuery,
  type TaskDraft,
  useAddGrade,
  useAddGradeTask,
  useDeleteGrade,
  useDeleteGradeTask,
  useDraftGradeTasks,
  useEditGradeTask,
  useRenameGrade,
} from "./queries";
import { EMPTY_TASK, TaskForm } from "./task-form";

const NEW_TASK: TaskDraft = { ...EMPTY_TASK };

export function LadderPage() {
  const positions = useQuery(positionsQuery);
  const [chosen, setChosen] = useState<number | null>(null);
  return (
    <GradingQuery query={positions}>
      {(all) => {
        const positionId = chosen ?? all[0]?.id;
        return (
          <>
            <Panel className="flex flex-col gap-3">
              <label htmlFor="ladder-position" className="font-semibold">
                Должность
              </label>
              <NativeSelect
                id="ladder-position"
                className="w-full [&>select]:h-11 [&>select]:rounded-full"
                value={positionId}
                onChange={(event) => setChosen(Number(event.target.value))}
              >
                {all.map((position) => (
                  <NativeSelectOption key={position.id} value={position.id}>
                    {position.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <p className="text-sm text-pretty text-muted-foreground">
                Правки не меняют текущие планы сотрудников. Они применятся,
                когда кто-то начнёт путь к грейду.
              </p>
            </Panel>
            {positionId !== undefined && (
              <Ladder key={positionId} positionId={positionId} />
            )}
          </>
        );
      }}
    </GradingQuery>
  );
}

function Ladder({ positionId }: { positionId: number }) {
  return (
    <GradingQuery query={useQuery(ladderQuery(positionId))}>
      {(ladder) => (
        <>
          {ladder.grades.length === 0 && (
            <Panel className="text-sm text-muted-foreground">
              У этой должности пока нет грейдов. Добавьте первый: с него
              сотрудники начинают.
            </Panel>
          )}
          {ladder.grades.map((grade, index) => (
            <Grade key={grade.id} grade={grade} lowest={index === 0} />
          ))}
          <AddGrade positionId={positionId} />
        </>
      )}
    </GradingQuery>
  );
}

function AddGrade({ positionId }: { positionId: number }) {
  const [name, setName] = useState("");
  const add = useAddGrade(positionId);
  return (
    <Panel>
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          add.mutate(name, { onSuccess: () => setName("") });
        }}
      >
        <label htmlFor="new-grade" className="font-semibold">
          Новый грейд в конце лестницы
        </label>
        <FormError error={add.error} />
        <div className="flex flex-wrap gap-2">
          <Input
            id="new-grade"
            className="h-11 min-w-48 flex-1 rounded-full px-4"
            placeholder="Например, Lead"
            required
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <Button type="submit" className={PILL} disabled={add.isPending}>
            Добавить грейд
          </Button>
        </div>
      </form>
    </Panel>
  );
}

function Grade({ grade, lowest }: { grade: LadderGrade; lowest: boolean }) {
  const [name, setName] = useState<string | null>(null); // while renaming
  const [form, setForm] = useState<TaskDraft | null>(null); // while adding
  const rename = useRenameGrade(grade.id);
  const remove = useDeleteGrade(grade.id);
  const add = useAddGradeTask(grade.id);
  const ask = useDraftGradeTasks(grade.id);

  return (
    <Panel className="flex flex-col gap-4">
      {name === null ? (
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-auto text-lg font-semibold wrap-anywhere">
            {grade.name}
          </h2>
          <Button
            variant="secondary"
            className={PILL}
            onClick={() => setName(grade.name)}
          >
            Переименовать
          </Button>
          {grade.can_delete && (
            <Button
              variant="ghost"
              className={PILL}
              disabled={remove.isPending}
              onClick={() => remove.mutate()}
            >
              Удалить грейд
            </Button>
          )}
        </div>
      ) : (
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            rename.mutate(name, { onSuccess: () => setName(null) });
          }}
        >
          <Input
            aria-label="Название грейда"
            className="h-11 min-w-48 flex-1 rounded-full px-4"
            required
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <Button type="submit" className={PILL} disabled={rename.isPending}>
            Сохранить
          </Button>
          <Button
            variant="ghost"
            className={PILL}
            onClick={() => setName(null)}
          >
            Отмена
          </Button>
        </form>
      )}
      <FormError error={rename.error ?? remove.error} />
      {lowest ? (
        <p className="text-sm text-muted-foreground">
          С этого грейда начинают, поэтому задач у него нет.
        </p>
      ) : (
        <>
          {grade.tasks.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Задач пока нет. Без них грейд нельзя подтвердить.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {grade.tasks.map((task) => (
                <li key={task.id}>
                  <LadderTask task={task} />
                </li>
              ))}
            </ul>
          )}
          {form ? (
            <div className="rounded-2xl bg-muted/60 p-4">
              <TaskForm
                value={form}
                onChange={setForm}
                error={add.error}
                pending={add.isPending}
                onCancel={() => setForm(null)}
                onSubmit={() =>
                  add.mutate(form, { onSuccess: () => setForm(null) })
                }
              />
            </div>
          ) : (
            <Button
              className={`${PILL} sm:self-start`}
              onClick={() => setForm(NEW_TASK)}
            >
              Добавить задачу
            </Button>
          )}
          <div className="border-t pt-4">
            <Drafts
              ask={ask}
              note="Claude предложит задачи для этого грейда. В лестницу попадёт только то, что вы добавите."
              adding={add.isPending}
              onAdd={(draft, done) => add.mutate(draft, { onSuccess: done })}
              onEdit={setForm}
            />
          </div>
        </>
      )}
    </Panel>
  );
}

function LadderTask({ task }: { task: GradeTask }) {
  const [form, setForm] = useState<TaskDraft | null>(null);
  const edit = useEditGradeTask(task.id);
  const remove = useDeleteGradeTask(task.id);

  if (form)
    return (
      <div className="rounded-2xl bg-muted/60 p-4">
        <TaskForm
          value={form}
          onChange={setForm}
          error={edit.error}
          pending={edit.isPending}
          submitLabel="Сохранить"
          onCancel={() => setForm(null)}
          onSubmit={() => edit.mutate(form, { onSuccess: () => setForm(null) })}
        />
      </div>
    );
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-muted/60 p-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-medium wrap-anywhere">{task.title}</h3>
        <Links amount={`+${task.links}`} className="text-sm" />
      </div>
      {task.description && (
        <p className="text-sm whitespace-pre-wrap wrap-anywhere text-muted-foreground">
          {task.description}
        </p>
      )}
      <span className={`${PLAIN_BADGE} self-start bg-card`}>
        {TYPES[task.type]}
      </span>
      <FormError error={remove.error} />
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          className={`${PILL} bg-card`}
          onClick={() =>
            setForm({
              title: task.title,
              description: task.description,
              type: task.type,
              size: task.size,
            })
          }
        >
          Изменить
        </Button>
        <Button
          variant="ghost"
          className={PILL}
          disabled={remove.isPending}
          onClick={() => remove.mutate()}
        >
          Удалить
        </Button>
      </div>
    </div>
  );
}
