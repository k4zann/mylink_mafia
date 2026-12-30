"use client";

import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClapperboardIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import type { JobDrawing } from "./jobs";
import { ShotStill } from "./shot-still";
import { ScreenMessage, StageLayout } from "./stage-layout";
import {
  addShot,
  changeShot,
  type Drawing,
  deleteShot,
  isLongLine,
  LIMITS,
  moveShot,
  type Shot,
  type Story,
  storySeconds,
} from "./story";
import type { StageProps } from "./workspace";

export function StoryStage({
  job,
  editor,
  editable,
  notice,
  footer,
  children,
}: StageProps & { children: React.ReactNode }) {
  const { story } = editor;
  const [selected, setSelected] = useState(0);
  if (!story)
    return (
      <StageLayout
        notice={notice}
        footer={footer}
        screen={
          <ScreenMessage>
            <ClapperboardIcon aria-hidden />
            Здесь появится раскадровка
          </ScreenMessage>
        }
      >
        <div className="flex flex-col gap-3" aria-hidden>
          <Skeleton className="h-11" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
        {children}
      </StageLayout>
    );

  const shown = Math.min(selected, story.shots.length - 1);

  /** The focus stays with the shot that was moved or added. */
  function rearrange(next: Story, focusId: string) {
    flushSync(() => editor.change(next));
    document.getElementById(focusId)?.focus();
  }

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
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="title">Название</FieldLabel>
          <Input
            id="title"
            className="h-11"
            value={story.title}
            maxLength={LIMITS.title}
            readOnly={!editable}
            aria-invalid={!story.title.trim()}
            onChange={(event) =>
              editor.type({ ...story, title: event.target.value })
            }
          />
        </Field>
      </FieldGroup>

      <section className="flex flex-col gap-3" aria-labelledby="shots">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="shots" className="font-medium">
            Раскадровка
          </h2>
          <p className="text-sm text-muted-foreground tabular-nums">
            Кадров: {story.shots.length} · примерно{" "}
            {Math.round(storySeconds(story))} с
          </p>
        </div>
        <ol className="flex flex-col gap-3">
          {story.shots.map((shot, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: shots have no id, and all fields are controlled
            <li key={index}>
              <ShotCard
                shot={shot}
                index={index}
                total={story.shots.length}
                drawings={job.drawings}
                names={story.drawings}
                editable={editable}
                onSelect={() => setSelected(index)}
                onType={(change) =>
                  editor.type(changeShot(story, index, change))
                }
                onMove={(to) => {
                  setSelected(to);
                  rearrange(
                    moveShot(story, index, to),
                    `shot-${to}-${to < index ? "up" : "down"}`,
                  );
                }}
                onDelete={() =>
                  rearrange(
                    deleteShot(story, index),
                    `shot-${Math.max(0, index - 1)}-line`,
                  )
                }
              />
            </li>
          ))}
        </ol>
        {editable && story.shots.length < LIMITS.shots && (
          <Button
            variant="outline"
            className="h-11"
            onClick={() => {
              setSelected(story.shots.length);
              rearrange(addShot(story), `shot-${story.shots.length}-line`);
            }}
          >
            <PlusIcon data-icon="inline-start" aria-hidden />
            Добавить кадр
          </Button>
        )}
      </section>

      <Cast
        title="Герои и предметы"
        drawings={story.drawings.filter(({ kind }) => kind === "figure")}
      />
      <Cast
        title="Места"
        drawings={story.drawings.filter(({ kind }) => kind === "place")}
      />
      {children}
    </StageLayout>
  );
}

/** Also used while the pictures are being drawn. */
export function ShotPager({
  shot,
  total,
  onOpen,
}: {
  shot: number;
  total: number;
  onOpen: (shot: number) => void;
}) {
  return (
    <div className="flex items-center justify-center gap-2">
      <Button
        variant="ghost"
        size="icon"
        className="size-11"
        aria-label="Предыдущий кадр"
        focusableWhenDisabled
        disabled={shot === 0}
        onClick={() => onOpen(shot - 1)}
      >
        <ChevronLeftIcon />
      </Button>
      <span className="min-w-24 text-center text-sm tabular-nums">
        Кадр {shot + 1} из {total}
      </span>
      <Button
        variant="ghost"
        size="icon"
        className="size-11"
        aria-label="Следующий кадр"
        focusableWhenDisabled
        disabled={shot >= total - 1}
        onClick={() => onOpen(shot + 1)}
      >
        <ChevronRightIcon />
      </Button>
    </div>
  );
}

function ShotCard({
  shot,
  index,
  total,
  drawings,
  names,
  editable,
  onSelect,
  onType,
  onMove,
  onDelete,
}: {
  shot: Shot;
  index: number;
  total: number;
  drawings: JobDrawing[];
  names: Drawing[];
  editable: boolean;
  onSelect: () => void;
  onType: (change: Partial<Shot>) => void;
  onMove: (to: number) => void;
  onDelete: () => void;
}) {
  const id = `shot-${index}`;
  const nameOf = (drawing: string) =>
    names.find((other) => other.id === drawing)?.name ?? drawing;
  const cast = shot.figures.map(({ drawing }) => nameOf(drawing)).join(", ");
  const long = isLongLine(shot.line);
  return (
    <Card size="sm" onFocusCapture={onSelect}>
      <CardContent className="flex gap-3">
        <div className="flex flex-col items-center gap-2">
          <span className="text-sm font-medium tabular-nums">{index + 1}</span>
          <ShotStill
            shot={shot}
            drawings={drawings}
            className="w-14 rounded-md"
          />
        </div>
        <FieldGroup className="min-w-0 flex-1 gap-3">
          <Field>
            <FieldLabel htmlFor={`${id}-line`}>Реплика</FieldLabel>
            <Textarea
              id={`${id}-line`}
              className="min-h-11"
              value={shot.line}
              maxLength={LIMITS.line}
              readOnly={!editable}
              aria-invalid={!shot.line.trim()}
              aria-describedby={long ? `${id}-long` : undefined}
              onChange={(event) => onType({ line: event.target.value })}
            />
            {long && (
              <FieldDescription id={`${id}-long`}>
                Больше 8 слов. Короткая реплика звучит живее: попробуйте
                разделить её на два кадра.
              </FieldDescription>
            )}
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-headline`}>
              Надпись на экране
            </FieldLabel>
            <Input
              id={`${id}-headline`}
              className="h-11"
              placeholder="Без надписи"
              value={shot.headline}
              maxLength={LIMITS.headline}
              readOnly={!editable}
              onChange={(event) => onType({ headline: event.target.value })}
            />
          </Field>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="min-w-0 text-muted-foreground wrap-anywhere">
              {nameOf(shot.place)}
              {cast && ` · ${cast}`}
            </p>
            {editable && (
              <div className="flex gap-1">
                <Button
                  id={`${id}-up`}
                  variant="ghost"
                  size="icon"
                  className="max-md:size-11"
                  aria-label={`Поднять кадр ${index + 1}`}
                  focusableWhenDisabled
                  disabled={index === 0}
                  onClick={() => onMove(index - 1)}
                >
                  <ArrowUpIcon />
                </Button>
                <Button
                  id={`${id}-down`}
                  variant="ghost"
                  size="icon"
                  className="max-md:size-11"
                  aria-label={`Опустить кадр ${index + 1}`}
                  focusableWhenDisabled
                  disabled={index === total - 1}
                  onClick={() => onMove(index + 1)}
                >
                  <ArrowDownIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="max-md:size-11"
                  aria-label={`Удалить кадр ${index + 1}`}
                  disabled={total === 1}
                  onClick={onDelete}
                >
                  <Trash2Icon />
                </Button>
              </div>
            )}
          </div>
        </FieldGroup>
      </CardContent>
    </Card>
  );
}

function Cast({ title, drawings }: { title: string; drawings: Drawing[] }) {
  if (drawings.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-medium">{title}</h2>
      <ItemGroup className="gap-2">
        {drawings.map((drawing) => (
          <Item key={drawing.id} role="listitem" variant="outline" size="sm">
            <ItemContent className="min-w-0">
              <ItemTitle>{drawing.name}</ItemTitle>
              <ItemDescription lang="en" className="line-clamp-none">
                {drawing.description}
              </ItemDescription>
            </ItemContent>
          </Item>
        ))}
      </ItemGroup>
    </section>
  );
}
