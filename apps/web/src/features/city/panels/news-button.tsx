"use client";

import { NewspaperIcon } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { NEWS_HREF } from "./address";
import { useGoTo } from "./navigation";
import { TOOL_BUTTON } from "./tool-button";

/** Opens the news from every page of MyCity, and closes it. */
export function NewsButton() {
  const goTo = useGoTo();
  const panel = useSearchParams().get("panel");
  const open = usePathname() === "/city" && panel === "news";
  return (
    <button
      type="button"
      data-news-button
      aria-label="Новости"
      aria-pressed={open}
      title="Новости"
      onClick={() => goTo(open ? "/city" : NEWS_HREF)}
      className={cn(
        TOOL_BUTTON,
        "aria-pressed:bg-primary aria-pressed:text-primary-foreground",
      )}
    >
      <NewspaperIcon className="size-5" aria-hidden />
    </button>
  );
}
