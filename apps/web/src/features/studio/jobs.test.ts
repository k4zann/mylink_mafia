import { expect, it } from "vitest";
import {
  canOpen,
  groupJobs,
  type Job,
  type JobDetail,
  jobTitle,
  requestError,
  STAGES,
  stageOf,
  stageState,
  upsertJob,
  workText,
} from "./jobs";
import { STORY } from "./story.fixture";

const job = (change: Partial<Job> = {}): Job => ({
  id: 1,
  section: "learning",
  position: null,
  request: "Как проверить кабель",
  status: "producing",
  step: null,
  error: null,
  title: null,
  is_safety_lesson: null,
  can_publish: false,
  video_id: null,
  created_at: "2026-12-30T09:00:00Z",
  ...change,
});

const detail = (change: Partial<JobDetail> = {}): JobDetail => ({
  ...job(),
  story: STORY,
  translation: null,
  drawings: STORY.drawings.map(({ id }) => ({ id, url: null })),
  preview_url: null,
  video_url: null,
  cover_url: null,
  ...change,
});
const drawn = STORY.drawings.map(({ id }) => ({ id, url: `/${id}.png` }));

const states = (change: Partial<JobDetail>) =>
  STAGES.map((stage) => stageState(detail(change), stage));

it("puts jobs that wait for the admin first and hides empty groups", () => {
  const jobs = [
    job({ id: 6, status: "published" }),
    job({ id: 5, status: "producing" }),
    job({ id: 4, status: "review" }),
    job({ id: 3, status: "queued" }),
    job({ id: 2, status: "draft" }),
    job({ id: 1, status: "rejected" }),
  ];
  expect(
    groupJobs(jobs).map((group) => [
      group.title,
      group.jobs.map(({ id }) => id),
    ]),
  ).toEqual([
    ["Ждут вас", [4, 2]],
    ["В работе", [5, 3]],
    ["Готовые", [6, 1]],
  ]);
});

it("finds the stage from the step and the status", () => {
  expect(stageOf(job())).toBe("story");
  expect(stageOf(job({ status: "draft", step: "script" }))).toBe("story");
  expect(stageOf(job({ step: "translation" }))).toBe("animation");
  expect(stageOf(job({ status: "failed", step: "assembly" }))).toBe("video");
  expect(stageOf(job({ status: "review", step: null }))).toBe("video");
});

it("moves on as soon as a draft is accepted, before the worker starts", () => {
  const queued = (change: Partial<JobDetail>) =>
    stageOf(detail({ status: "queued", ...change }));
  expect(queued({ step: null, story: null, drawings: [] })).toBe("story");
  expect(queued({ step: "script" })).toBe("pictures");
  expect(queued({ step: "pictures", drawings: drawn })).toBe("animation");
  expect(
    queued({ step: "voice", drawings: drawn, preview_url: "/preview" }),
  ).toBe("video");
});

it("shows the state of each stage", () => {
  expect(states({ status: "draft", step: "pictures" })).toEqual([
    "done",
    "current",
    "waiting",
    "waiting",
  ]);
  expect(states({ step: "voice" })[2]).toBe("working");
  expect(states({ status: "failed", step: "voice" })[2]).toBe("failed");
  expect(states({ status: "published" })).toEqual(Array(4).fill("done"));
});

it("opens only the current stage and the stages with content", () => {
  const open = (change: Partial<JobDetail>) =>
    STAGES.filter((stage) => canOpen(detail(change), stage));
  expect(open({ status: "draft", step: "script" })).toEqual(["story"]);
  expect(
    open({ step: "assembly", drawings: drawn, preview_url: "/p" }),
  ).toEqual([...STAGES]);
  expect(
    open({ status: "review", story: null, drawings: [], video_url: "/v" }),
  ).toEqual(["video"]);
});

it("counts the drawn pictures and estimates the rest", () => {
  expect(
    workText(
      detail({
        step: "pictures",
        drawings: [
          { id: "a", url: "/a" },
          ...["b", "c", "d", "e"].map((id) => ({ id, url: null })),
        ],
      }),
    ),
  ).toEqual({
    title: "Рисуем картинки: готово 1 из 5",
    detail: "Осталось примерно 1 мин 20 с.",
  });
});

it("updates a known job in place and adds a new one first", () => {
  const jobs = [job({ id: 2 }), job({ id: 1 })];
  const done = job({ id: 1, status: "review" });
  expect(upsertJob(jobs, done)).toEqual([jobs[0], done]);
  expect(upsertJob(jobs, job({ id: 3 })).map(({ id }) => id)).toEqual([
    3, 2, 1,
  ]);
});

it("uses the start of the request until there is a title", () => {
  expect(jobTitle(job({ title: "Кабель" }))).toBe("Кабель");
  expect(jobTitle(job({ request: " Как\n\nпроверить " }))).toBe(
    "Как проверить",
  );
  expect(jobTitle(job({ request: "а".repeat(500) }))).toBe(
    `${"а".repeat(100)}…`,
  );
});

it("checks the request length without surrounding spaces", () => {
  expect(requestError("  аб  ")).toBeDefined();
  expect(requestError("а".repeat(20_001))).toBeDefined();
  expect(requestError(` ${"а".repeat(20_000)} `)).toBeUndefined();
});
