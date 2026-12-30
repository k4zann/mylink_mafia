"use client";

import { useQuery } from "@tanstack/react-query";
import { JobActions } from "./job-actions";
import { audience, JobBadges } from "./job-labels";
import { jobTitle } from "./jobs";
import { jobQuery } from "./queries";
import { StudioQuery } from "./studio-query";
import { VideoStage } from "./video-stage";
import { Workspace } from "./workspace";

export function JobPage({ id, isAdmin }: { id: number; isAdmin: boolean }) {
  return (
    <StudioQuery query={useQuery(jobQuery(id))}>
      {(job) => (
        <>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h1 className="text-xl font-semibold wrap-anywhere">
              {jobTitle(job)}
            </h1>
            <div role="status">
              <JobBadges job={job} />
            </div>
            <p className="text-sm text-muted-foreground">{audience(job)}</p>
          </div>
          {isAdmin ? (
            <Workspace job={job} />
          ) : (
            <VideoStage job={job} notice={null} footer={null}>
              <JobActions job={job} isAdmin={false} />
            </VideoStage>
          )}
        </>
      )}
    </StudioQuery>
  );
}
