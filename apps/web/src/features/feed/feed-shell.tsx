"use client";

import { useQuery } from "@tanstack/react-query";
import { AppHeader } from "@/components/app-header";
import type { User } from "@/features/auth/session";
import { funQuery } from "./queries";

/** Fills a phone screen with the videos, under the bar. On a wide screen they sit below it. */
export function FeedShell({
  user,
  children,
}: {
  user: User;
  children: React.ReactNode;
}) {
  const fun = useQuery(funQuery);
  const hasNewFun = fun.data?.some((video) => !video.watched) ?? false;
  return (
    <div className="relative flex h-dvh flex-col md:gap-4 md:pb-4">
      <div className="absolute inset-x-0 top-0 z-20 *:before:hidden md:static">
        <AppHeader user={user} hasNewFun={hasNewFun} />
      </div>
      <div className="dark relative mx-auto min-h-0 w-full flex-1 overflow-hidden bg-background text-foreground md:aspect-9/16 md:w-auto md:min-w-80 md:rounded-xl">
        {children}
      </div>
    </div>
  );
}
