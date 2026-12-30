"use client";

import { useQuery } from "@tanstack/react-query";
import { UserIcon } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { LogoutButton } from "@/features/auth/logout-button";
import { canOpenStudio } from "@/features/auth/roles";
import type { User } from "@/features/auth/session";
import { cn } from "@/lib/utils";
import { funQuery, type Video } from "./queries";

/** A phone-shaped screen with the section tabs and the user menu above the videos. */
export function FeedShell({
  user,
  section,
  children,
}: {
  user: User;
  section?: Video["section"];
  children: React.ReactNode;
}) {
  const fun = useQuery(funQuery);
  const hasUnwatched = fun.data?.some((video) => !video.watched) ?? false;
  return (
    <div className="dark flex-1 bg-background text-foreground">
      <div className="relative mx-auto h-dvh max-w-[calc(100dvh*9/16)] min-w-80 overflow-hidden">
        <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex h-24 items-start justify-center bg-linear-to-b from-black/60 to-transparent pt-2 *:pointer-events-auto">
          <nav className="flex" aria-label="Разделы">
            <Tab href="/" selected={section === "fun"} dot={hasUnwatched}>
              Веселье
            </Tab>
            <Tab href="/learning" selected={section === "learning"}>
              Обучение
            </Tab>
          </nav>
          <UserMenu user={user} />
        </header>
        {children}
      </div>
    </div>
  );
}

function Tab({
  href,
  selected,
  dot = false,
  children,
}: {
  href: string;
  selected: boolean;
  dot?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={selected ? "page" : undefined}
      className="relative flex h-11 items-center px-3 font-medium underline-offset-8 opacity-70 drop-shadow-md aria-[current=page]:font-semibold aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:opacity-100"
    >
      {children}
      {dot && (
        <span className="absolute top-2 right-1 size-2 rounded-full bg-destructive">
          <span className="sr-only">, есть новые видео</span>
        </span>
      )}
    </Link>
  );
}

function UserMenu({ user }: { user: User }) {
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-2 right-2 size-11"
            aria-label="Профиль"
          />
        }
      >
        <UserIcon className="size-6" />
      </PopoverTrigger>
      <PopoverContent align="end">
        <PopoverHeader>
          <PopoverTitle>{user.name}</PopoverTitle>
          <PopoverDescription>{user.position.name}</PopoverDescription>
        </PopoverHeader>
        <div className="flex justify-between gap-2">
          {canOpenStudio(user) && (
            <Link
              href="/studio"
              className={cn(buttonVariants({ variant: "outline" }), "h-11")}
            >
              Студия
            </Link>
          )}
          <LogoutButton />
        </div>
      </PopoverContent>
    </Popover>
  );
}
