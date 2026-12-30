"use client";

import { useQuery } from "@tanstack/react-query";
import { CircleXIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { JobActions } from "./job-actions";
import { audience, JobBadges } from "./job-labels";
import { JobSteps } from "./job-steps";
import { type JobDetail, jobTitle } from "./jobs";
import { jobQuery } from "./queries";
import { StudioQuery } from "./studio-query";

export function JobPage({ id, isAdmin }: { id: number; isAdmin: boolean }) {
  return (
    <StudioQuery query={useQuery(jobQuery(id))}>
      {(job) => (
        <>
          <div className="flex flex-col gap-2">
            <h1 className="text-xl font-semibold wrap-anywhere">
              {jobTitle(job)}
            </h1>
            <p className="text-sm text-muted-foreground">{audience(job)}</p>
            <div role="status">
              <JobBadges job={job} />
            </div>
          </div>
          <div className="grid items-start gap-6 md:grid-cols-[18rem_minmax(0,1fr)]">
            {job.video_url ? (
              <Preview videoUrl={job.video_url} coverUrl={job.cover_url} />
            ) : (
              <JobSteps job={job} />
            )}
            <div className="flex min-w-0 flex-col gap-6">
              {job.status === "failed" && (
                <Alert variant="destructive">
                  <CircleXIcon aria-hidden />
                  <AlertTitle>Не удалось создать видео</AlertTitle>
                  <AlertDescription className="wrap-anywhere">
                    {job.error ?? "Причина неизвестна."}
                  </AlertDescription>
                </Alert>
              )}
              <JobActions job={job} isAdmin={isAdmin} />
              {job.scenes.length > 0 && <Script scenes={job.scenes} />}
              <Card>
                <CardHeader>
                  <CardTitle>
                    <h2>Исходный запрос</h2>
                  </CardTitle>
                </CardHeader>
                <CardContent className="whitespace-pre-wrap wrap-anywhere">
                  {job.request}
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}
    </StudioQuery>
  );
}

function Preview({
  videoUrl,
  coverUrl,
}: {
  videoUrl: string;
  coverUrl: string | null;
}) {
  return (
    // biome-ignore lint/a11y/useMediaCaption: the full text is in the script on this page
    <video
      src={videoUrl}
      poster={coverUrl ?? undefined}
      className="mx-auto aspect-9/16 w-full max-w-72 rounded-xl bg-muted"
      aria-label="Предпросмотр видео"
      preload="metadata"
      controls
      playsInline
    />
  );
}

function Script({ scenes }: { scenes: JobDetail["scenes"] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Сценарий</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="flex flex-col gap-5">
          {scenes.map((scene, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: scenes have no id and keep their order
            <li key={index} className="flex flex-col gap-1 wrap-anywhere">
              <h3 className="font-medium">
                {index + 1}. {scene.headline}
              </h3>
              <p>{scene.narration}</p>
              {scene.translation && (
                <p lang="kk" className="text-muted-foreground">
                  {scene.translation}
                </p>
              )}
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
