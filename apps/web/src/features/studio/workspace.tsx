"use client";

import { ArrowRightIcon, CircleXIcon, MicIcon } from "lucide-react";
import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { FormError } from "@/features/auth/form";
import { AnimationStage } from "./animation-stage";
import { JobActions } from "./job-actions";
import {
  isActive,
  type JobDetail,
  STAGE_NAMES,
  type Stage,
  stageOf,
  workText,
} from "./jobs";
import { PicturesStage } from "./pictures-stage";
import { useJobAction } from "./queries";
import { StageTabs } from "./stage-tabs";
import { StoryStage } from "./story-stage";
import { useLeaveWarning } from "./use-leave-warning";
import { type StoryEditor, useStoryEditor } from "./use-story-editor";
import { Request, VideoStage } from "./video-stage";

export type StageProps = {
  job: JobDetail;
  editor: StoryEditor;
  editable: boolean;
  /** What the worker is doing, or what went wrong. */
  notice: React.ReactNode;
  /** The main button. */
  footer: React.ReactNode;
};

const CONTINUE: Record<Stage, string> = {
  story: "Нарисовать картинки",
  pictures: "Озвучить и оживить",
  animation: "Собрать видео",
  video: "Собрать видео",
};

/** Where an admin directs a video, stage by stage. */
export function Workspace({ job }: { job: JobDetail }) {
  const storyEditor = useStoryEditor(job);
  const run = useJobAction(job.id);
  useLeaveWarning(storyEditor.dirty);

  const current = stageOf(job);
  // An opened stage stays open while the admin edits, and until the worker moves on.
  const phase = isActive(job) ? current : "idle";
  const [opened, setOpened] = useState<{ stage: Stage; phase: string }>();
  const shown = opened?.phase === phase ? opened.stage : current;
  const editable =
    job.story !== null &&
    ["draft", "failed", "review"].includes(job.status) &&
    !run.isPending;

  const open = (stage: Stage) => setOpened({ stage, phase });

  // Saving may move the job to an earlier stage; the admin stays where they are editing.
  const editor: StoryEditor = {
    ...storyEditor,
    change: (story) => {
      open(shown);
      storyEditor.change(story);
    },
    type: (story) => {
      open(shown);
      storyEditor.type(story);
    },
  };

  async function proceed() {
    // Saving a failed video turns it into a draft.
    const saved = await editor.save();
    if (!saved) return;
    run.mutate(saved.status === "failed" ? "retry" : "continue", {
      onSuccess: () => {
        setOpened(undefined);
        editor.reset();
      },
    });
  }

  const busy = run.isPending || editor.saving;
  const main = mainAction(job, current, shown, editor.needsVoice);
  const props: StageProps = {
    job,
    editor,
    editable,
    notice: <Notice job={job} editor={editor} shown={shown} />,
    footer: main && (
      <div className="flex flex-col gap-2">
        <FormError error={run.error ?? editor.saveError} />
        <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {editor.error ??
              (editor.saving
                ? "Сохраняем…"
                : editor.dirty
                  ? "Есть несохранённые правки"
                  : editor.revision > 0 && "Все правки сохранены")}
          </p>
          <Button
            variant={main.opensCurrent ? "outline" : "brand"}
            className="h-11 max-sm:w-full sm:px-6"
            disabled={!main.opensCurrent && (run.isPending || !!editor.error)}
            onClick={() => (main.opensCurrent ? open(current) : proceed())}
          >
            {busy && !main.opensCurrent && (
              <Spinner data-icon="inline-start" aria-hidden />
            )}
            {main.label}
            <ArrowRightIcon data-icon="inline-end" aria-hidden />
          </Button>
        </div>
      </div>
    ),
  };
  const actions = (
    <JobActions
      job={job}
      isAdmin
      unsaved={editor.dirty}
      onEdit={job.story ? () => open("animation") : undefined}
    />
  );

  return (
    <>
      {(job.story || !job.video_url) && (
        <StageTabs job={job} shown={shown} onOpen={open} />
      )}
      {shown === "story" && (
        <StoryStage {...props}>
          <Request text={job.request} />
          {actions}
        </StoryStage>
      )}
      {shown === "pictures" && editor.story && (
        <PicturesStage {...props} story={editor.story} />
      )}
      {shown === "animation" && editor.story && (
        <AnimationStage {...props} story={editor.story} />
      )}
      {(shown === "video" || (shown !== "story" && !editor.story)) && (
        <VideoStage job={job} notice={props.notice} footer={props.footer}>
          {actions}
        </VideoStage>
      )}
    </>
  );
}

function mainAction(
  job: JobDetail,
  current: Stage,
  shown: Stage,
  needsVoice: boolean,
): { opensCurrent?: boolean; label: string } | undefined {
  if (needsVoice) return { label: "Озвучить заново" };
  if (shown !== current)
    return { opensCurrent: true, label: `К этапу «${STAGE_NAMES[current]}»` };
  if (job.status === "draft") return { label: CONTINUE[current] };
  if (job.status === "failed") return { label: "Повторить" };
}

function Notice({
  job,
  editor,
  shown,
}: {
  job: JobDetail;
  editor: StoryEditor;
  shown: Stage;
}) {
  if (isActive(job)) {
    const { title, detail } = workText(job);
    return (
      <Alert role="status">
        <Spinner role="presentation" aria-hidden />
        <AlertTitle className="tabular-nums">{title}</AlertTitle>
        <AlertDescription>
          {detail} Страницу можно закрыть: работа продолжится.
        </AlertDescription>
      </Alert>
    );
  }
  if (editor.needsVoice)
    return (
      <Alert role="status">
        <MicIcon aria-hidden />
        <AlertTitle>Реплики изменились</AlertTitle>
        <AlertDescription className="flex flex-col items-start gap-3">
          Нынешняя озвучка больше не подходит: после сохранения голос нужно
          записать заново. Картинки останутся.
          <span className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="max-md:h-11"
              disabled={editor.saving || !!editor.error}
              onClick={editor.save}
            >
              Только сохранить
            </Button>
            <Button
              variant="ghost"
              className="max-md:h-11"
              disabled={editor.saving}
              onClick={editor.reset}
            >
              Отменить правки
            </Button>
          </span>
        </AlertDescription>
      </Alert>
    );
  if (job.status === "failed")
    return (
      <Alert variant="destructive">
        <CircleXIcon aria-hidden />
        <AlertTitle>Не удалось закончить этап</AlertTitle>
        <AlertDescription className="wrap-anywhere">
          {job.error ?? "Причина неизвестна."}
        </AlertDescription>
      </Alert>
    );
  if (job.status === "review" && shown !== "video")
    return (
      <Alert role="status">
        <AlertDescription>
          Видео уже собрано. После любой правки его нужно будет собрать заново —
          это около 30 секунд.
        </AlertDescription>
      </Alert>
    );
}
