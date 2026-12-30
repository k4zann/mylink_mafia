"use client";

import { ImageOffIcon } from "lucide-react";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { DrawingDialog } from "./drawing-dialog";
import { isActive } from "./jobs";
import { CHECKERED, Picture } from "./picture";
import { ShotStill } from "./shot-still";
import { StageLayout } from "./stage-layout";
import type { Drawing, Story } from "./story";
import { ShotPager } from "./story-stage";
import type { StageProps } from "./workspace";

export function PicturesStage({
  job,
  editor,
  editable,
  notice,
  footer,
  story,
}: StageProps & { story: Story }) {
  const [selected, setSelected] = useState(0);
  const [openedId, setOpenedId] = useState<string>();
  const shown = Math.min(selected, story.shots.length - 1);
  const opened = story.drawings.find(({ id }) => id === openedId);
  const urlOf = (id: string) =>
    job.drawings.find((drawing) => drawing.id === id)?.url ?? null;

  const gallery = (title: string, kind: Drawing["kind"]) => {
    const drawings = story.drawings.filter((drawing) => drawing.kind === kind);
    if (drawings.length === 0) return null;
    return (
      <section className="flex flex-col gap-3">
        <h2 className="font-medium">{title}</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {drawings.map((drawing) => (
            <li key={drawing.id}>
              <DrawingTile
                drawing={drawing}
                url={urlOf(drawing.id)}
                drawingNow={isActive(job)}
                onOpen={() => setOpenedId(drawing.id)}
              />
            </li>
          ))}
        </ul>
      </section>
    );
  };

  return (
    <StageLayout
      notice={notice}
      footer={footer}
      screen={
        <ShotStill
          shot={story.shots[shown]}
          drawings={job.drawings}
          words
          className="size-full"
        />
      }
      controls={
        <ShotPager
          shot={shown}
          total={story.shots.length}
          onOpen={setSelected}
        />
      }
    >
      {gallery("Герои и предметы", "figure")}
      {gallery("Места", "place")}
      {opened && (
        <DrawingDialog
          key={opened.id}
          job={job}
          editor={editor}
          editable={editable}
          story={story}
          drawing={opened}
          url={urlOf(opened.id)}
          onClose={() => setOpenedId(undefined)}
        />
      )}
    </StageLayout>
  );
}

function DrawingTile({
  drawing,
  url,
  drawingNow,
  onOpen,
}: {
  drawing: Drawing;
  url: string | null;
  drawingNow: boolean;
  onOpen: () => void;
}) {
  const shape = drawing.kind === "place" ? "aspect-9/16" : "aspect-3/4";
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full flex-col gap-2 rounded-xl text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {url ? (
        <span
          className={cn(
            "block w-full overflow-hidden rounded-xl ring-1 ring-foreground/10",
            shape,
            drawing.kind === "figure" && CHECKERED,
          )}
        >
          <Picture
            key={url}
            src={url}
            alt=""
            className={cn(
              "animate-in duration-500 fade-in",
              drawing.kind === "place" ? "object-cover" : "object-contain p-2",
            )}
          />
        </span>
      ) : drawingNow ? (
        <Skeleton className={cn("w-full rounded-xl", shape)} />
      ) : (
        <span
          className={cn(
            "flex w-full items-center justify-center rounded-xl bg-muted text-muted-foreground",
            shape,
          )}
        >
          <ImageOffIcon aria-hidden />
        </span>
      )}
      <span className="wrap-anywhere">
        {drawing.name}
        {!url && (
          <span className="text-muted-foreground">
            {drawingNow ? " · рисуем" : " · нет картинки"}
          </span>
        )}
      </span>
    </button>
  );
}
