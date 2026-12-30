"use client";

import { ChevronDownIcon, MenuIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AppBar, Logo } from "@/components/app-bar";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { LogoutButton } from "@/features/auth/logout-button";
import { canOpenStudio } from "@/features/auth/roles";
import type { User } from "@/features/auth/session";
import { cn } from "@/lib/utils";

type Section = { href: string; label: string; current: boolean; dot: boolean };

/** Navigation for signed-in pages. `hasNewFun` puts a dot on the Fun section. */
export function AppHeader({
  user,
  hasNewFun = false,
}: {
  user: User;
  hasNewFun?: boolean;
}) {
  const pathname = usePathname();
  const sections: Section[] = [
    { href: "/", label: "Веселье", current: pathname === "/", dot: hasNewFun },
    {
      href: "/learning",
      label: "Обучение",
      current: pathname === "/learning",
      dot: false,
    },
  ];
  if (canOpenStudio(user)) {
    sections.push({
      href: "/studio",
      label: "Студия",
      current: pathname.startsWith("/studio"),
      dot: false,
    });
  }

  return (
    <AppBar>
      <nav className="flex flex-1" aria-label="Разделы">
        {sections.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            aria-current={section.current ? "page" : undefined}
            className={cn(
              "relative flex h-11 items-center rounded-sm px-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring aria-[current=page]:font-medium aria-[current=page]:text-foreground md:px-3",
              // A phone has room for the two feeds; the menu lists everything.
              section.href === "/studio" && "max-md:hidden",
            )}
          >
            {section.label}
            {section.dot && <NewDot className="absolute top-2.5 right-0" />}
          </Link>
        ))}
      </nav>
      <UserMenu user={user} />
      <PhoneMenu user={user} sections={sections} />
    </AppBar>
  );
}

function NewDot({ className }: { className?: string }) {
  return (
    <span className={cn("size-1.5 rounded-full bg-brand", className)}>
      <span className="sr-only">, есть новые видео</span>
    </span>
  );
}

function UserMenu({ user }: { user: User }) {
  return (
    <Popover>
      <PopoverTrigger
        render={<Button variant="ghost" className="h-11 max-md:hidden" />}
      >
        <span className="max-w-48 truncate">{user.name}</span>
        <ChevronDownIcon data-icon="inline-end" aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={12}>
        <PopoverHeader>
          <PopoverTitle className="wrap-anywhere">{user.name}</PopoverTitle>
          <PopoverDescription>{user.position.name}</PopoverDescription>
        </PopoverHeader>
        <LogoutButton />
      </PopoverContent>
    </Popover>
  );
}

/** Opens over the bar, with its logo and button in the same places. */
function PhoneMenu({ user, sections }: { user: User; sections: Section[] }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="brand"
            size="icon"
            className="size-11 md:hidden"
            aria-label="Открыть меню"
          />
        }
      >
        <MenuIcon className="size-5" />
      </SheetTrigger>
      <SheetContent
        side="top"
        showCloseButton={false}
        className="dark max-h-[calc(100dvh-1.5rem)] gap-0 overflow-y-auto rounded-xl bg-background text-foreground data-[side=top]:inset-x-3 data-[side=top]:top-3 data-[side=top]:border-b-0 data-[side=top]:data-ending-style:translate-y-0 data-[side=top]:data-starting-style:translate-y-0 md:hidden"
      >
        <SheetTitle className="sr-only">Меню</SheetTitle>
        <div className="flex h-14 shrink-0 items-center justify-between pr-1.5 pl-4">
          <Logo />
          <SheetClose
            render={
              <Button
                variant="brand"
                size="icon"
                className="size-11"
                aria-label="Закрыть меню"
              />
            }
          >
            <XIcon className="size-5" />
          </SheetClose>
        </div>
        <nav className="px-4 pt-10" aria-label="Меню">
          <ul className="divide-y border-b">
            {sections.map((section) => (
              <li key={section.href}>
                <Link
                  href={section.href}
                  aria-current={section.current ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className="flex h-16 items-center gap-2 text-2xl tracking-tight text-muted-foreground outline-none focus-visible:text-foreground focus-visible:underline focus-visible:underline-offset-8 aria-[current=page]:text-foreground"
                >
                  {section.label}
                  {section.dot && <NewDot />}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center justify-between gap-4 px-4 pt-10 pb-4">
          <div className="min-w-0">
            <p className="font-medium wrap-anywhere">{user.name}</p>
            <p className="text-muted-foreground">{user.position.name}</p>
          </div>
          <LogoutButton />
        </div>
      </SheetContent>
    </Sheet>
  );
}
