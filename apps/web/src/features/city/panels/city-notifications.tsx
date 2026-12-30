"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AwardIcon,
  BellIcon,
  Building2Icon,
  CakeIcon,
  GiftIcon,
  HandHelpingIcon,
  HeartIcon,
  type LucideIcon,
  PartyPopperIcon,
  ShoppingBagIcon,
  TrendingUpIcon,
  UsersIcon,
} from "lucide-react";
import { useRef, useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  cityActions,
  meQuery,
  type Notification,
  notificationsQuery,
  useCity,
} from "../api";
import { formatTime } from "../home/dates";
import { LinksIcon } from "./links-icon";
import { POPOVER } from "./look";
import { CityLink } from "./navigation";
import { PanelError } from "./panel";
import { TOOL_BUTTON, toolWindowOffset } from "./tool-button";
import { useWide } from "./use-wide";

const ICONS: Record<string, LucideIcon | typeof LinksIcon> = {
  thanks: HeartIcon,
  wish: CakeIcon,
  reward: GiftIcon,
  team: UsersIcon,
  links: LinksIcon,
  purchase: ShoppingBagIcon,
  award: AwardIcon,
  celebration: PartyPopperIcon,
  growth: TrendingUpIcon,
  help: HandHelpingIcon,
  city: Building2Icon,
};

export function CityNotifications({ unread }: { unread: number }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  // Beside the city the window starts where the panels do.
  const wide = useWide();
  const notifications = useQuery({ ...notificationsQuery, enabled: open });

  /** The list itself is not loaded again, so new items stay marked until it is closed. */
  async function markRead() {
    try {
      const items = await queryClient.fetchQuery(notificationsQuery);
      if (items.some((item) => !item.read))
        await cityActions.readNotifications();
      await queryClient.invalidateQueries({ queryKey: meQuery.queryKey });
    } catch {
      // The list shows its own error, and the count stays until the next try.
    }
  }

  return (
    <Popover
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (value) markRead();
      }}
    >
      <PopoverTrigger
        ref={button}
        className={TOOL_BUTTON}
        aria-label={
          unread > 0 ? `Уведомления, новых: ${unread}` : "Уведомления"
        }
        title="Уведомления"
      >
        <BellIcon className="size-5" aria-hidden />
        {unread > 0 && (
          <span className="absolute -top-0.5 right-0 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-[#d5291a] px-1 text-[0.6875rem] font-bold text-white tabular-nums">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        alignOffset={() => toolWindowOffset(button.current)}
        sideOffset={wide ? 26 : 14}
        className={cn(
          POPOVER,
          "max-h-[min(32rem,var(--available-height))] w-[min(23.5rem,calc(100vw-1.5rem))] overflow-hidden",
        )}
      >
        <PopoverTitle className="px-5 pt-5 pb-2 text-lg font-semibold tracking-tight">
          Уведомления
        </PopoverTitle>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-3 pb-3">
          {notifications.data ? (
            <List items={notifications.data} onOpen={() => setOpen(false)} />
          ) : notifications.isError ? (
            <PanelError onRetry={() => notifications.refetch()} />
          ) : (
            <div role="status" className="space-y-2 px-2 pb-2">
              <span className="sr-only">Загрузка</span>
              <Skeleton className="h-12 rounded-2xl" />
              <Skeleton className="h-12 rounded-2xl" />
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function List({
  items,
  onOpen,
}: {
  items: Notification[];
  onOpen: () => void;
}) {
  const now = useCity().data?.now;
  if (items.length === 0)
    return (
      <p className="px-2 pb-3 text-muted-foreground">Пока ничего нового.</p>
    );
  return (
    <ul>
      {items.map((item) => (
        <li key={item.id}>
          {item.href ? (
            <CityLink
              href={item.href}
              onClick={onOpen}
              className="flex items-center gap-3 rounded-2xl px-2 py-2.5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
            >
              <Content item={item} now={now} />
            </CityLink>
          ) : (
            <div className="flex items-center gap-3 px-2 py-2.5">
              <Content item={item} now={now} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function Content({ item, now }: { item: Notification; now?: string }) {
  const Icon = ICONS[item.kind] ?? BellIcon;
  return (
    <>
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted">
        <Icon className="size-5" aria-hidden />
      </span>
      <span
        className={cn(
          "min-w-0 flex-1 text-[0.9375rem] leading-5",
          !item.read && "font-medium",
        )}
      >
        {item.text}
        {!item.read && <span className="sr-only"> (новое)</span>}
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1 text-sm text-muted-foreground tabular-nums">
        {when(item.created_at, now)}
        {!item.read && (
          <span className="size-2 rounded-full bg-brand" aria-hidden />
        )}
      </span>
    </>
  );
}

const day = new Intl.DateTimeFormat("ru", {
  day: "numeric",
  month: "short",
  timeZone: "Asia/Almaty",
});

/** The time for today's notifications, the date for older ones. */
function when(createdAt: string, now?: string) {
  const date = new Date(createdAt);
  return !now || day.format(date) === day.format(new Date(now))
    ? formatTime(createdAt)
    : day.format(date);
}
