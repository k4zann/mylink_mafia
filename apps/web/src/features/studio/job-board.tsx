"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AudioLinesIcon,
  ClapperboardIcon,
  FilmIcon,
  ImagesIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { audience, JobBadges } from "./job-labels";
import {
  groupJobs,
  isActive,
  type Job,
  jobTitle,
  STAGE_NAMES,
  STAGES,
  type Stage,
  stageOf,
} from "./jobs";
import { Picture } from "./picture";
import { jobsQuery } from "./queries";
import { StudioQuery } from "./studio-query";

const ICONS: Record<Stage, LucideIcon> = {
  story: ClapperboardIcon,
  pictures: ImagesIcon,
  animation: AudioLinesIcon,
  video: FilmIcon,
};

export function JobBoard({ isAdmin }: { isAdmin: boolean }) {
  return (
    <StudioQuery query={useQuery(jobsQuery)}>
      {(jobs) =>
        jobs.length === 0 ? (
          <NoJobs isAdmin={isAdmin} />
        ) : (
          groupJobs(jobs).map((group) => (
            <section key={group.title} className="flex flex-col gap-3">
              <h2 className="font-medium">
                {group.title}{" "}
                <span className="text-muted-foreground tabular-nums">
                  {group.jobs.length}
                </span>
              </h2>
              <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:grid-cols-4 md:gap-x-4 lg:grid-cols-6">
                {group.jobs.map((job) => (
                  <li key={job.id}>
                    <JobCard job={job} />
                  </li>
                ))}
              </ul>
            </section>
          ))
        )
      }
    </StudioQuery>
  );
}

function JobCard({ job }: { job: Job }) {
  const stage = stageOf(job);
  const Icon = ICONS[stage];
  return (
    <Link
      href={`/studio/ai/${job.id}`}
      className="group flex flex-col gap-2 rounded-xl text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="relative flex aspect-9/16 w-full flex-col items-center justify-center gap-2 overflow-hidden rounded-xl bg-muted text-muted-foreground ring-1 ring-foreground/10 group-hover:ring-foreground/30">
        {job.video_id === null ? (
          <>
            {isActive(job) ? (
              <Spinner className="size-6" aria-hidden />
            ) : (
              <Icon className="size-6" aria-hidden />
            )}
            {STAGE_NAMES[stage]}
            <span className="text-xs">
              Этап {STAGES.indexOf(stage) + 1} из {STAGES.length}
            </span>
          </>
        ) : (
          <Picture
            // The address stays the same when the video is made again.
            src={`/api/feed/studio/jobs/${job.id}/cover?v=${job.video_id}`}
            alt=""
            className="object-cover"
          />
        )}
      </span>
      <span className="line-clamp-2 font-medium wrap-anywhere group-hover:underline group-hover:underline-offset-4">
        {jobTitle(job)}
      </span>
      <span className="text-muted-foreground">{audience(job)}</span>
      <JobBadges job={job} />
    </Link>
  );
}

function NoJobs({ isAdmin }: { isAdmin: boolean }) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>
          {isAdmin ? "Видео пока нет" : "Нет уроков на проверку"}
        </EmptyTitle>
        <EmptyDescription>
          {isAdmin
            ? "Введите тему выше, и первое видео появится здесь."
            : "Здесь появятся уроки по технике безопасности для вашей должности. Их увидят сотрудники только после вашего одобрения."}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
