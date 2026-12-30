"use client";

import { PartyPopperIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { placeHref } from "./address";
import { FLOATING } from "./look";
import { CityLink } from "./navigation";

export function CelebrationBanner() {
  const [closed, setClosed] = useState(false);
  if (closed) return null;
  return (
    <div
      role="status"
      className={cn(
        FLOATING,
        "flex items-center gap-2 rounded-full h-13 pr-2 pl-3 text-sm font-medium whitespace-nowrap sm:pl-4 sm:text-[0.9375rem] motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-4",
      )}
    >
      <PartyPopperIcon
        className="size-5 shrink-0 text-brand max-[24rem]:hidden"
        aria-hidden
      />
      Праздник на площади!
      <CityLink
        href={placeHref("square")}
        className="flex h-9 items-center rounded-full bg-muted px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring"
      >
        Кто пришёл
      </CityLink>
      <button
        type="button"
        aria-label="Скрыть"
        onClick={() => setClosed(true)}
        className="grid size-9 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
      >
        <XIcon className="size-4" aria-hidden />
      </button>
    </div>
  );
}
