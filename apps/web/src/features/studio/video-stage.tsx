import { FilmIcon } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { type JobDetail, stageState } from "./jobs";
import { ScreenMessage, StageLayout } from "./stage-layout";

/** The finished video. It is all that an expert sees, and all there is for an old video. */
export function VideoStage({
  job,
  notice,
  footer,
  children,
}: {
  job: JobDetail;
  notice: React.ReactNode;
  footer: React.ReactNode;
  /** The approval. */
  children: React.ReactNode;
}) {
  return (
    <StageLayout
      notice={notice}
      footer={footer}
      screen={
        job.video_url ? (
          // biome-ignore lint/a11y/useMediaCaption: the full text is in the script on this page
          <video
            key={job.video_url}
            src={job.video_url}
            poster={job.cover_url ?? undefined}
            className="size-full"
            aria-label="Готовое видео"
            preload="metadata"
            controls
            playsInline
          />
        ) : (
          <ScreenMessage>
            <FilmIcon aria-hidden />
            {stageState(job, "video") === "working"
              ? "Готовое видео появится здесь"
              : "Готового видео нет"}
          </ScreenMessage>
        )
      }
    >
      {children}
      {job.story && (
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Сценарий</h2>
            </CardTitle>
            <CardDescription>
              Реплики на русском и перевод на казахский для субтитров
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="flex list-decimal flex-col gap-3 pl-5">
              {job.story.shots.map((shot, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: shots have no id and keep their order here
                <li key={index} className="wrap-anywhere">
                  {shot.line}
                  {job.translation?.[index] && (
                    <p lang="kk" className="text-muted-foreground">
                      {job.translation[index]}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}
      <Request text={job.request} />
    </StageLayout>
  );
}

export function Request({ text }: { text: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Исходный запрос</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="max-h-60 overflow-y-auto whitespace-pre-wrap wrap-anywhere">
        {text}
      </CardContent>
    </Card>
  );
}
