"use client";

import { useQuery } from "@tanstack/react-query";
import { Trash2Icon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { FormError } from "@/features/auth/form";
import type { Video } from "@/features/feed/queries";
import { Picture } from "./picture";
import { studioVideosQuery, useDeleteVideo } from "./queries";
import { StudioQuery } from "./studio-query";

export function VideoList() {
  const remove = useDeleteVideo();
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-medium">Опубликованные видео</h2>
      <FormError error={remove.error} />
      <StudioQuery query={useQuery(studioVideosQuery)}>
        {(videos) =>
          videos.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Видео пока нет</EmptyTitle>
                <EmptyDescription>
                  Загрузите первое видео, и оно появится здесь.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:grid-cols-4 md:gap-x-4 lg:grid-cols-6">
              {videos.map((video) => (
                <li key={video.id} className="relative">
                  <VideoCard video={video} />
                  <Button
                    variant="secondary"
                    size="icon"
                    className="absolute top-2 right-2 size-11"
                    aria-label={`Удалить видео «${video.title}»`}
                    disabled={remove.isPending}
                    onClick={() => {
                      if (
                        window.confirm(
                          `Удалить видео «${video.title}»? Вернуть его будет нельзя.`,
                        )
                      )
                        remove.mutate(video.id);
                    }}
                  >
                    <Trash2Icon />
                  </Button>
                </li>
              ))}
            </ul>
          )
        }
      </StudioQuery>
    </section>
  );
}

function VideoCard({ video }: { video: Video }) {
  const audience =
    video.section === "fun"
      ? "Веселье"
      : `Обучение · ${video.positions.map(({ name }) => name).join(", ") || "для всех"}`;
  return (
    <Link
      href={`/videos/${video.id}`}
      className="group flex flex-col gap-2 rounded-xl text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="aspect-9/16 w-full overflow-hidden rounded-xl bg-muted ring-1 ring-foreground/10 group-hover:ring-foreground/30">
        <Picture src={video.cover_url} alt="" className="object-cover" />
      </span>
      <span className="line-clamp-2 font-medium wrap-anywhere group-hover:underline group-hover:underline-offset-4">
        {video.title}
      </span>
      <span className="text-muted-foreground">
        {audience} · {video.author ?? "Создано ИИ"}
      </span>
    </Link>
  );
}
