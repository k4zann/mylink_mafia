"use client";

import { AudioLinesIcon } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { ShotControls } from "./shot-controls";
import { ShotTimeline } from "./shot-timeline";
import { ScreenMessage, StageLayout } from "./stage-layout";
import { changeShot, type Story } from "./story";
import { usePreview } from "./use-preview";
import type { StageProps } from "./workspace";

export function AnimationStage({
  job,
  editor,
  editable,
  notice,
  footer,
  story,
}: StageProps & { story: Story }) {
  const { preview_url: url } = job;
  const preview = usePreview(url && `${url}?r=${editor.revision}`);
  const index = Math.min(preview.selected, story.shots.length - 1);
  return (
    <StageLayout
      pinned
      notice={notice}
      footer={footer}
      screen={
        <>
          {preview.shown === null && (
            <ScreenMessage>
              {url ? (
                <>
                  <Spinner aria-hidden />
                  Открываем анимацию…
                </>
              ) : (
                <>
                  <AudioLinesIcon aria-hidden />
                  Анимация появится здесь, когда будет готова озвучка
                </>
              )}
            </ScreenMessage>
          )}
          {preview.pages.map((page) => (
            <iframe
              key={page}
              ref={preview.connect(page)}
              src={page}
              title="Анимация"
              allow="autoplay"
              tabIndex={-1}
              aria-hidden={page !== preview.shown}
              onLoad={() => preview.greet(page)}
              className={cn(
                "absolute inset-0 size-full",
                page !== preview.shown && "opacity-0",
              )}
            />
          ))}
        </>
      }
      controls={url && <ShotTimeline preview={preview} />}
    >
      <ShotControls
        shot={story.shots[index]}
        number={index + 1}
        total={story.shots.length}
        drawings={story.drawings}
        disabled={!editable}
        onChoose={(change) => editor.change(changeShot(story, index, change))}
        onType={(change) => editor.type(changeShot(story, index, change))}
      />
    </StageLayout>
  );
}
