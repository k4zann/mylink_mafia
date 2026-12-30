"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { type City, type Me, newsQuery } from "../api";
import { Avatar } from "../avatar";
import { CityLink } from "../panels/navigation";
import { plural } from "../statuses";
import { WishButton } from "../thanks";
import { isOccasion, NEWS_KINDS, type NewsItem, newsLink } from "./news-kinds";

const COMPACT_ITEMS = 4;

const LINK =
  "rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring";

type Props = {
  city: City;
  me: Me | null | undefined;
  /** The narrow card beside the 3D city: titles only, a few items. */
  compact?: boolean;
};

/** "Сегодня" as a list of short items. It loads the news itself. */
export function NewsList({ compact = false, ...people }: Props) {
  const news = useQuery(newsQuery);

  if (!news.data)
    return news.isError ? (
      <div
        role="alert"
        className="flex items-center justify-between gap-3 py-2"
      >
        <p className="text-sm text-muted-foreground">Новости не загрузились.</p>
        <Button
          variant="secondary"
          className="h-10 rounded-full px-4"
          disabled={news.isFetching}
          onClick={() => news.refetch()}
        >
          Повторить
        </Button>
      </div>
    ) : (
      <NewsSkeleton compact={compact} />
    );

  const { items } = news.data;
  if (items.length === 0)
    return (
      <p className="py-2 text-sm text-muted-foreground">
        Сегодня новостей пока нет. Хорошего дня!
      </p>
    );
  if (!compact)
    return (
      <ul className="grid gap-5">
        {items.map((item) => (
          <FullItem key={item.key} item={item} {...people} />
        ))}
      </ul>
    );
  const hidden = items.length - COMPACT_ITEMS;
  return (
    <>
      <ul className="grid gap-1.5">
        {items.slice(0, COMPACT_ITEMS).map((item) => (
          <CompactItem key={item.key} item={item} {...people} />
        ))}
      </ul>
      {hidden > 0 && (
        <Link
          href="/home"
          className={cn(LINK, "mt-2 inline-block text-sm text-[#0062b3]")}
        >
          Ещё {plural(hidden, "новость", "новости", "новостей")}
        </Link>
      )}
    </>
  );
}

type ItemProps = Omit<Props, "compact"> & { item: NewsItem };

function FullItem({ item, city, me }: ItemProps) {
  const link = newsLink(item, city.teams);
  const person = city.people.find(({ id }) => id === item.person_id);
  return (
    <li className="flex gap-3.5">
      <NewsPicture item={item} city={city} className="size-11" />
      <div className="min-w-0 flex-1">
        <h3 className="leading-snug font-semibold text-pretty">{item.title}</h3>
        <p className="mt-0.5 text-sm leading-relaxed text-pretty text-muted-foreground">
          {item.text}{" "}
          {link && (
            <CityLink
              href={link.href}
              aria-label={`${link.label}: ${item.title}`}
              className={cn(
                LINK,
                "font-medium whitespace-nowrap text-[#0062b3]",
              )}
            >
              {link.label}
            </CityLink>
          )}
        </p>
        {person && isOccasion(item.kind) && (
          <div className="mt-2 empty:hidden">
            <WishButton person={person} me={me} variant="row" />
          </div>
        )}
      </div>
    </li>
  );
}

function CompactItem({ item, city, me }: ItemProps) {
  const link = newsLink(item, city.teams);
  const person = city.people.find(({ id }) => id === item.person_id);
  return (
    <li className="flex items-start gap-2.5">
      <NewsPicture item={item} city={city} className="size-8" />
      <div className="min-w-0 flex-1 pt-1.5 text-sm leading-5">
        {link ? (
          <CityLink href={link.href} className={LINK}>
            {item.title}
          </CityLink>
        ) : (
          <p>{item.title}</p>
        )}
        {person && isOccasion(item.kind) && (
          <div className="mt-1.5 empty:hidden">
            <WishButton person={person} me={me} variant="row" />
          </div>
        )}
      </div>
    </li>
  );
}

/** The person's portrait, or an icon for news without a person. */
function NewsPicture({
  item,
  city,
  className,
}: {
  item: NewsItem;
  city: City;
  className: string;
}) {
  const { icon: Icon, colors } = NEWS_KINDS[item.kind];
  const person = city.people.find(({ id }) => id === item.person_id);
  if (!person)
    return (
      <span
        className={cn(
          "grid shrink-0 place-items-center rounded-full",
          colors,
          className,
        )}
      >
        <Icon className="size-1/2" aria-hidden />
      </span>
    );
  return (
    <span className={cn("relative shrink-0", className)}>
      <Avatar person={person} className="size-full rounded-full" />
      <span
        className={cn(
          "absolute -right-1 -bottom-1 grid size-1/2 place-items-center rounded-full ring-2 ring-card",
          colors,
        )}
      >
        <Icon className="size-3/5" aria-hidden />
      </span>
    </span>
  );
}

function NewsSkeleton({ compact }: { compact: boolean }) {
  return (
    <div role="status" className={cn("grid", compact ? "gap-3" : "gap-6")}>
      <span className="sr-only">Загружаем новости…</span>
      {["a", "b", "c", "d", ...(compact ? [] : ["e", "f"])].map((key) => (
        <div key={key} className="flex items-center gap-3.5">
          <Skeleton
            className={cn(
              "shrink-0 rounded-full",
              compact ? "size-8" : "size-11",
            )}
          />
          <div className="grid flex-1 gap-2">
            <Skeleton className="h-4 w-2/3 rounded-full" />
            {!compact && <Skeleton className="h-4 w-full rounded-full" />}
          </div>
        </div>
      ))}
    </div>
  );
}
