import type { components } from "@/lib/api/schema";

export type Job = components["schemas"]["JobOut"];
export type JobDetail = components["schemas"]["JobDetail"];
export type JobDrawing = components["schemas"]["JobDrawing"];
export type JobStatus = components["schemas"]["JobStatus"];
export type JobStep = components["schemas"]["JobStep"];

export const STAGES = ["story", "pictures", "animation", "video"] as const;
export type Stage = (typeof STAGES)[number];
export type StageState = "done" | "current" | "working" | "failed" | "waiting";

export const STAGE_NAMES: Record<Stage, string> = {
  story: "История",
  pictures: "Картинки",
  animation: "Анимация",
  video: "Видео",
};

const STAGE_OF_STEP: Record<JobStep, Stage> = {
  script: "story",
  pictures: "pictures",
  translation: "animation",
  voice: "animation",
  assembly: "video",
};

const GROUPS: { title: string; statuses: JobStatus[] }[] = [
  { title: "Ждут вас", statuses: ["draft", "review"] },
  { title: "В работе", statuses: ["queued", "producing"] },
  { title: "С ошибкой", statuses: ["failed"] },
  { title: "Готовые", statuses: ["published", "rejected"] },
];

const SECONDS_PER_PICTURE = 20;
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

export function stageOf(job: Job | JobDetail): Stage {
  if (["review", "published", "rejected"].includes(job.status)) return "video";
  // Until the worker starts, `step` is the pause just accepted, so look at what is missing.
  if (job.status === "queued" && "story" in job && job.story) {
    if (job.drawings.some(({ url }) => !url)) return "pictures";
    return job.preview_url ? "video" : "animation";
  }
  return job.step ? STAGE_OF_STEP[job.step] : "story";
}

export function stageState(job: JobDetail, stage: Stage): StageState {
  const distance = STAGES.indexOf(stage) - STAGES.indexOf(stageOf(job));
  if (distance < 0) return "done";
  if (distance > 0) return "waiting";
  if (isActive(job)) return "working";
  if (job.status === "failed") return "failed";
  return job.status === "published" ? "done" : "current";
}

export function canOpen(job: JobDetail, stage: Stage): boolean {
  if (stage === stageOf(job)) return true;
  return {
    story: job.story !== null,
    pictures: job.drawings.some(({ url }) => url),
    animation: job.preview_url !== null,
    video: job.video_url !== null,
  }[stage];
}

/** What the worker is doing now, and roughly how long it takes. */
export function workText(job: JobDetail): { title: string; detail: string } {
  if (job.status === "queued" || !job.step)
    return {
      title: "В очереди",
      detail: "Начнём, как только студия закончит предыдущую работу.",
    };
  const drawn = job.drawings.filter(({ url }) => url).length;
  const total = job.drawings.length;
  return {
    script: { title: "Пишем историю", detail: "Обычно около 40 секунд." },
    pictures: {
      title: `Рисуем картинки: готово ${drawn} из ${total}`,
      detail: `Осталось примерно ${duration(
        Math.max(1, total - drawn) * SECONDS_PER_PICTURE,
      )}.`,
    },
    translation: {
      title: "Проверяем реплики и переводим на казахский",
      detail: "Вместе с озвучкой это около 15 секунд.",
    },
    voice: { title: "Записываем голос", detail: "Обычно около 15 секунд." },
    assembly: { title: "Собираем видео", detail: "Обычно около 30 секунд." },
  }[job.step];
}

function duration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return [minutes && `${minutes} мин`, rest && `${rest} с`]
    .filter(Boolean)
    .join(" ");
}

export function requestError(request: string): string | undefined {
  const { length } = request.trim();
  if (length < REQUEST_MIN) return `Введите не менее ${REQUEST_MIN} символов.`;
  if (length > REQUEST_MAX)
    return `Текст слишком длинный: ${length.toLocaleString("ru")} символов из ${REQUEST_MAX.toLocaleString("ru")}.`;
}
