"use client";

import { ImageOffIcon, RefreshCwIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { FormError } from "@/features/auth/form";
import { cn } from "@/lib/utils";
import { type JobDetail, stageOf } from "./jobs";
import { CHECKERED, Picture } from "./picture";
import { useRedraw } from "./queries";
import { type Drawing, LIMITS, posesOf, type Story } from "./story";
import type { StoryEditor } from "./use-story-editor";

export function DrawingDialog({
  job,
  editor,
  editable,
  story,
  drawing,
  url,
  onClose,
}: {
  job: JobDetail;
  editor: StoryEditor;
  editable: boolean;
  story: Story;
  drawing: Drawing;
  url: string | null;
  onClose: () => void;
}) {
  const [description, setDescription] = useState(drawing.description);
  const redraw = useRedraw(job.id);
  const poses = posesOf(story, drawing);
  const original = story.drawings.find(({ id }) => id === drawing.based_on);
  const changed = description.trim() !== drawing.description;
  const busy = redraw.isPending || editor.saving;

  async function start() {
    // The API redraws its own copy of the story, so it must have the latest edits.
    if (!(await editor.save())) return;
    redraw.mutate(
      {
        drawingId: drawing.id,
        description: changed ? description.trim() : null,
      },
      {
        onSuccess: () => {
          editor.reset();
          onClose();
        },
      },
    );
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-3xl sm:grid-cols-2">
        <div
          className={cn(
            "mx-auto aspect-9/16 h-[40dvh] overflow-hidden rounded-lg sm:h-auto sm:w-full",
            drawing.kind === "figure" ? CHECKERED : "bg-muted",
          )}
        >
          {url ? (
            <Picture src={url} alt={drawing.name} className="object-contain" />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground">
              <ImageOffIcon aria-hidden />
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <DialogHeader>
            <DialogTitle className="pr-8 wrap-anywhere">
              {drawing.name}
            </DialogTitle>
            <DialogDescription>
              {drawing.kind === "place" ? "Место" : "Герой или предмет"}
              {original && ` · поза на основе «${original.name}»`}
            </DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="description">
              {original ? "Что меняется в позе" : "Описание для художника"}
            </FieldLabel>
            <Textarea
              id="description"
              lang="en"
              className="min-h-32"
              value={description}
              maxLength={LIMITS.description}
              readOnly={!editable || busy}
              aria-describedby="description-hint"
              onChange={(event) => setDescription(event.target.value)}
            />
            <FieldDescription id="description-hint">
              На английском: так нейросеть рисует точнее.
            </FieldDescription>
          </Field>
          {editable && (
            <>
              <FormError error={redraw.error ?? editor.saveError} />
              {editor.error && (
                <p className="text-destructive">{editor.error}</p>
              )}
              <Button
                className="h-11"
                disabled={busy || !description.trim() || !!editor.error}
                onClick={start}
              >
                {busy ? (
                  <Spinner data-icon="inline-start" aria-hidden />
                ) : (
                  <RefreshCwIcon data-icon="inline-start" aria-hidden />
                )}
                {changed ? "Нарисовать по новому описанию" : "Перерисовать"}
              </Button>
              <p className="text-muted-foreground">
                {poses.length > 0 &&
                  `Вместе с картинкой обновятся позы: ${poses.map(({ name }) => name).join(", ")}. `}
                {stageOf(job) !== "pictures" &&
                  "После этого видео вернётся на этап «Картинки»."}
              </p>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
