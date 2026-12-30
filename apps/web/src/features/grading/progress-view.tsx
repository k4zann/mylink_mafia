import { STATUSES, TYPES } from "./labels";
import {
  Bar,
  Links,
  Panel,
  PLAIN_BADGE,
  READY_BADGE,
  WAITING_BADGE,
} from "./look";
import type { Progress, Summary, Task } from "./queries";

const BADGES: Record<Task["status"], string> = {
  open: PLAIN_BADGE,
  submitted: WAITING_BADGE,
  approved: READY_BADGE,
};

/** The grade, and the bar towards the next one or a note that there is none. */
export function GradeProgress({ progress }: { progress: Summary }) {
  const { grade, next_grade, required_done, required_total } = progress;
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <p>
          <span className="block text-sm text-muted-foreground">Грейд</span>
          <span className="text-2xl font-semibold tracking-tight wrap-anywhere">
            {grade.name}
          </span>
        </p>
        {next_grade ? (
          <p className="text-sm text-muted-foreground">
            До «{next_grade.name}»:{" "}
            <span className="font-medium text-foreground tabular-nums">
              {required_done} из {required_total}
            </span>
          </p>
        ) : (
          <span className={PLAIN_BADGE}>Максимальный грейд</span>
        )}
      </div>
      {next_grade && (
        <Bar
          done={required_done}
          total={required_total}
          label={`До грейда ${next_grade.name}`}
        />
      )}
      {progress.ready && (
        <span className={`${READY_BADGE} self-start`}>
          Готов к следующему грейду
        </span>
      )}
    </div>
  );
}

function TaskList({
  title,
  empty,
  tasks,
  actions,
}: {
  title: string;
  empty: string;
  tasks: Task[];
  actions: (task: Task) => React.ReactNode;
}) {
  return (
    <Panel className="flex flex-col gap-3">
      <h2 className="font-semibold">
        {title}{" "}
        <span className="font-normal text-muted-foreground">
          {tasks.length}
        </span>
      </h2>
      {tasks.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {tasks.map((task) => (
            <li
              key={task.id}
              className="flex flex-col gap-2 rounded-2xl bg-muted/60 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-medium wrap-anywhere">{task.title}</h3>
                <Links amount={`+${task.links}`} className="text-sm" />
              </div>
              {task.description && (
                <p className="text-sm whitespace-pre-wrap wrap-anywhere text-muted-foreground">
                  {task.description}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <span className={BADGES[task.status]}>
                  {STATUSES[task.status]}
                </span>
                <span className={`${PLAIN_BADGE} bg-card`}>
                  {TYPES[task.type]}
                </span>
              </div>
              {task.status !== "open" && task.comment && (
                <p className="text-sm wrap-anywhere">
                  <span className="text-muted-foreground">Комментарий: </span>
                  {task.comment}
                </p>
              )}
              {task.status === "open" && task.review_comment && (
                <p className="text-sm wrap-anywhere">
                  <span className="text-muted-foreground">Возвращена: </span>
                  {task.review_comment}
                </p>
              )}
              {actions(task)}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/** Required and extra tasks, apart. */
export function Tasks({
  progress,
  actions,
}: {
  progress: Progress;
  actions: (task: Task) => React.ReactNode;
}) {
  return (
    <>
      {progress.next_grade && (
        <TaskList
          title={`Для грейда «${progress.next_grade.name}»`}
          empty="Обязательных задач пока нет."
          tasks={progress.tasks.filter((task) => task.required)}
          actions={actions}
        />
      )}
      <TaskList
        title="Дополнительные задачи"
        empty="Дополнительных задач пока нет."
        tasks={progress.tasks.filter((task) => !task.required)}
        actions={actions}
      />
    </>
  );
}
