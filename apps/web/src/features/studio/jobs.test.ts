import { expect, it } from "vitest";
import {
  groupJobs,
  type Job,
  jobTitle,
  requestError,
  stepStates,
  stepText,
  upsertJob,
} from "./jobs";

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

const states = (change: Partial<Job>) =>
  stepStates(job(change)).map(({ state }) => state);

it("puts jobs waiting for review first and hides empty groups", () => {
  const jobs = [
    job({ id: 5, status: "published" }),
    job({ id: 4, status: "producing" }),
    job({ id: 3, status: "review" }),
    job({ id: 2, status: "queued" }),
    job({ id: 1, status: "rejected" }),
  ];
  expect(
    groupJobs(jobs).map((group) => [
      group.title,
      group.jobs.map(({ id }) => id),
    ]),
  ).toEqual([
    ["Ждут проверки", [3]],
    ["В работе", [4, 2]],
    ["Готовые", [5, 1]],
  ]);
});

it("describes the current step", () => {
  expect(stepText(job({ step: "pictures" }))).toBe(
    "Шаг 4 из 5: рисуем картинки",
  );
  expect(stepText(job())).toBe("Шаг 1 из 5: пишем сценарий");
});

it("shows progress for each status", () => {
  expect(states({ step: "voice" })).toEqual([
    "done",
    "done",
    "current",
    "waiting",
    "waiting",
  ]);
  expect(states({ status: "failed", step: "translation" })).toEqual([
    "done",
    "failed",
    "waiting",
    "waiting",
    "waiting",
  ]);
  expect(states({ status: "queued", step: "translation" })).toEqual([
    "done",
    "waiting",
    "waiting",
    "waiting",
    "waiting",
  ]);
  expect(new Set(states({ status: "review" }))).toEqual(new Set(["done"]));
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
