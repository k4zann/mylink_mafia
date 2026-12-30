import type { components } from "@/lib/api/schema";

export type Job = components["schemas"]["JobOut"];
export type JobDetail = components["schemas"]["JobDetail"];
export type JobStatus = components["schemas"]["JobStatus"];
export type JobStep = components["schemas"]["JobStep"];
export type StepState = "done" | "current" | "failed" | "waiting";

const STEPS: { step: JobStep; label: string; action: string }[] = [
  { step: "script", label: "Сценарий", action: "пишем сценарий" },
  {
    step: "translation",
    label: "Перевод на казахский",
    action: "переводим на казахский",
  },
  { step: "voice", label: "Озвучка", action: "записываем голос" },
  { step: "pictures", label: "Картинки", action: "рисуем картинки" },
  { step: "assembly", label: "Сборка видео", action: "собираем видео" },
];

const GROUPS: { title: string; statuses: JobStatus[] }[] = [
  { title: "Ждут проверки", statuses: ["review"] },
  { title: "В работе", statuses: ["queued", "producing"] },
  { title: "С ошибкой", statuses: ["failed"] },
  { title: "Готовые", statuses: ["published", "rejected"] },
];

const REQUEST_MIN = 3;
const REQUEST_MAX = 20_000;
const TITLE_MAX = 100;

/** Groups in the order an admin needs them, without the empty ones. */
export function groupJobs(jobs: Job[]): { title: string; jobs: Job[] }[] {
  return GROUPS.map(({ title, statuses }) => ({
    title,
    jobs: jobs.filter((job) => statuses.includes(job.status)),
  })).filter((group) => group.jobs.length > 0);
}

/** The worker will change this job, so the page must keep asking for updates. */
export function isActive(job: Job): boolean {
  return job.status === "queued" || job.status === "producing";
}

/** Replaces the job where it is, or puts a new one first. */
export function upsertJob(jobs: Job[], job: Job): Job[] {
  return jobs.some(({ id }) => id === job.id)
    ? jobs.map((other) => (other.id === job.id ? job : other))
    : [job, ...jobs];
}

export function jobTitle(job: Job): string {
  if (job.title) return job.title;
  const request = job.request.replace(/\s+/g, " ").trim();
  return request.length > TITLE_MAX
    ? `${request.slice(0, TITLE_MAX).trimEnd()}…`
    : request;
}

// A job that has not reported a step yet is at the first one.
function stepIndex(job: Job): number {
  return Math.max(
    0,
    STEPS.findIndex(({ step }) => step === job.step),
  );
}

export function stepText(job: Job): string {
  const index = stepIndex(job);
  return `Шаг ${index + 1} из ${STEPS.length}: ${STEPS[index].action}`;
}

/** A retried job is queued at the step that failed: the steps before it stay done. */
export function stepStates(
  job: Job,
): { step: JobStep; label: string; state: StepState }[] {
  const reached = stepIndex(job);
  const state = (index: number): StepState => {
    if (!isActive(job) && job.status !== "failed") return "done";
    if (index < reached) return "done";
    if (index > reached || job.status === "queued") return "waiting";
    return job.status === "failed" ? "failed" : "current";
  };
  return STEPS.map(({ step, label }, index) => ({
    step,
    label,
    state: state(index),
  }));
}

export function requestError(request: string): string | undefined {
  const { length } = request.trim();
  if (length < REQUEST_MIN) return `Введите не менее ${REQUEST_MIN} символов.`;
  if (length > REQUEST_MAX)
    return `Текст слишком длинный: ${length.toLocaleString("ru")} символов из ${REQUEST_MAX.toLocaleString("ru")}.`;
}
