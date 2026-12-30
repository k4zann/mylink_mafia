"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item";
import { audience, JobBadges } from "./job-labels";
import { groupJobs, type Job, jobTitle, stepText } from "./jobs";
import { jobsQuery } from "./queries";
import { StudioQuery } from "./studio-query";

export function JobList({ isAdmin }: { isAdmin: boolean }) {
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
                <span className="text-muted-foreground">
                  {group.jobs.length}
                </span>
              </h2>
              <ul className="flex flex-col gap-2">
                {group.jobs.map((job) => (
                  <li key={job.id}>
                    <JobRow job={job} />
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

function JobRow({ job }: { job: Job }) {
  return (
    <Item variant="outline" render={<Link href={`/studio/${job.id}`} />}>
      <ItemContent className="min-w-0">
        <ItemTitle className="line-clamp-2 wrap-anywhere">
          {jobTitle(job)}
        </ItemTitle>
        <ItemDescription>{audience(job)}</ItemDescription>
        {job.status === "producing" && (
          <ItemDescription>{stepText(job)}</ItemDescription>
        )}
        <JobBadges job={job} />
      </ItemContent>
      <ItemActions>
        <ChevronRightIcon className="size-4" aria-hidden />
      </ItemActions>
    </Item>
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
