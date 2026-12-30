"use client";

import { useQuery } from "@tanstack/react-query";
import { usePathname } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { User } from "@/features/auth/session";
import { FeedShell } from "./feed-shell";
import { FunFeed } from "./fun-feed";
import { LearningFeed } from "./learning-feed";
import { funQuery } from "./queries";

const FUN = "/";
const LEARNING = "/learning";

const triggerClass =
  "px-3 text-base drop-shadow-md group-data-horizontal/tabs:after:inset-x-3 group-data-horizontal/tabs:after:bottom-0";

/**
 * The videos, with a switch between Fun and Learning on top of them.
 * The address holds the open tab, so it survives a reload and can be shared.
 * Both feeds stay loaded, so each keeps its place.
 */
export function Reels({ user }: { user: User }) {
  const tab = usePathname() === LEARNING ? LEARNING : FUN;
  const fun = useQuery(funQuery);
  const hasNewFun = fun.data?.some((video) => !video.watched) ?? false;

  // Changes the address without loading a page, which would restart the videos.
  const open = (path: string) => window.history.replaceState(null, "", path);

  return (
    <FeedShell user={user}>
      <Tabs value={tab} onValueChange={open} className="h-full">
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex h-20 justify-center bg-linear-to-b from-black/60 to-transparent pt-1">
          <TabsList
            variant="line"
            aria-label="Видео"
            className="pointer-events-auto group-data-horizontal/tabs:h-9"
          >
            <TabsTrigger value={FUN} className={triggerClass}>
              Веселье
              {hasNewFun && (
                <span className="absolute top-1 right-0.5 size-1.5 rounded-full bg-brand">
                  <span className="sr-only">, есть новые видео</span>
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value={LEARNING} className={triggerClass}>
              Обучение
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value={FUN} keepMounted className="h-full">
          <FunFeed shown={tab === FUN} onOpenLearning={() => open(LEARNING)} />
        </TabsContent>
        <TabsContent value={LEARNING} keepMounted className="h-full">
          <LearningFeed shown={tab === LEARNING} />
        </TabsContent>
      </Tabs>
    </FeedShell>
  );
}
