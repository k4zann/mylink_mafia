"use client";

import {
  Building2Icon,
  ChevronLeftIcon,
  UserRoundPlusIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useMe } from "./api";
import { Avatar } from "./avatar";
import { Links } from "./links";
import { HeaderTools } from "./panels/header-tools";
import { CITY_COLORS } from "./panels/look";
import { CityLink } from "./panels/navigation";
import { ToastPlace } from "./panels/toast-place";

/** MyCity's own bar. It floats over the city, so its three parts are separate pills. */
export function CityHeader() {
  const pathname = usePathname();
  const me = useMe().data;
  const awardsReady = me?.awards.some((award) => award.state === "ready");

  const tabs = [
    {
      href: "/city",
      label: "Город",
      current: pathname === "/city",
    },
    {
      href: "/city/achievements",
      label: "Достижения",
      current: pathname === "/city/achievements",
      dot: awardsReady,
    },
    // Guests have no character to grow.
    ...(me === null
      ? []
      : [
          {
            href: "/city/growth",
            label: "Мой рост",
            current: pathname === "/city/growth",
          },
        ]),
  ];

  return (
    <header
      className={cn(
        CITY_COLORS,
        "pointer-events-none sticky top-0 z-30 grid grid-cols-[auto_1fr] items-center gap-2 p-3 *:pointer-events-auto lg:grid-cols-[1fr_auto_1fr] lg:p-4",
      )}
    >
      <div className="flex h-12 items-center gap-1 justify-self-start rounded-full bg-card pr-4 pl-1.5 shadow-sm">
        <Link
          href="/home"
          aria-label="На главную MyLink"
          className="grid size-9 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
        >
          <ChevronLeftIcon className="size-5" />
        </Link>
        <span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground max-[24rem]:hidden">
          <Building2Icon className="size-4" aria-hidden />
        </span>
        <span className="ml-1 font-semibold tracking-tight">MyCity</span>
      </div>
      <nav
        aria-label="Разделы MyCity"
        className="flex max-w-full gap-0.5 overflow-x-auto rounded-full bg-card p-1 shadow-sm max-lg:order-3 max-lg:col-span-2 max-lg:justify-self-center"
      >
        {tabs.map((tab) => (
          <CityLink
            key={tab.href}
            href={tab.href}
            aria-current={tab.current ? "page" : undefined}
            className={cn(
              "flex h-10 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring sm:px-4",
              tab.current &&
                "bg-primary text-primary-foreground hover:bg-primary",
            )}
          >
            {tab.label}
            {tab.dot && (
              <span className="size-1.5 rounded-full bg-brand">
                <span className="sr-only">Есть награда</span>
              </span>
            )}
          </CityLink>
        ))}
      </nav>
      <div
        data-header-tools
        className="flex h-12 items-center gap-1 justify-self-end rounded-full bg-card px-1.5 shadow-sm"
      >
        <HeaderTools />
        {me && (
          <Link
            href="/city/growth"
            aria-label={`Мой персонаж, ${me.links} линков`}
            className="flex h-9 items-center gap-2.5 rounded-full pl-2.5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
          >
            <Links amount={me.links} />
            <Avatar person={me.person} className="size-9 rounded-full" />
          </Link>
        )}
        {me === null && pathname !== "/city/character" && (
          <Link
            href="/city/character"
            className="flex h-9 items-center gap-2 rounded-full bg-primary px-3.5 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/85 focus-visible:ring-3 focus-visible:ring-ring max-lg:w-9 max-lg:justify-center max-lg:px-0"
          >
            <UserRoundPlusIcon className="size-4.5" aria-hidden />
            <span className="max-lg:sr-only">Создать персонажа</span>
          </Link>
        )}
      </div>
      <ToastPlace />
    </header>
  );
}
