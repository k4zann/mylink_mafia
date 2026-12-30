"use client";

import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { type City, type Me, newsQuery, useCity } from "../api";
import { Avatar } from "../avatar";
import { formatToday } from "../home/dates";
import { CityLink } from "../panels/navigation";
import { WishButton } from "../thanks";
import { isOccasion, NEWS_KINDS, type NewsItem, newsLink } from "./news-kinds";
import { readingTime } from "./reading-time";
import { recentThanks } from "./recent-thanks";
import { ThanksList } from "./thanks-list";

const LINK =
  "rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring";

type Props = {
  city: City;
  me: Me | null | undefined;
};

/** The body of the city's news panel. It loads the news itself. */
export function NewsList({ city, me }: Props) {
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
      <NewsSkeleton />
    );

  const { items } = news.data;
  const thanks = me ? recentThanks(me.thanks, city.now) : [];
  return (
    <>
      {thanks.length > 0 && <ThanksList thanks={thanks} city={city} />}
      {items.length > 0 ? (
        <ul className="grid gap-5">
          {items.map((item) => (
            <NewsRow key={item.key} item={item} city={city} me={me} />
          ))}
        </ul>
      ) : (
        <p className="py-2 text-sm text-muted-foreground">
          Сегодня новостей пока нет. Хорошего дня!
        </p>
      )}
    </>
  );
}

/** "Среда, 30 декабря" and how long the news take to read. */
export function NewsMeta() {
  const now = useCity().data?.now;
  const seconds = useQuery(newsQuery).data?.seconds;
  if (!now) return null;
  return (
    <p className="text-sm text-muted-foreground">
      {formatToday(now)}
      {seconds ? (
        <>
          {" · "}
          <span className="whitespace-nowrap">
            Читать {readingTime(seconds)}
          </span>
        </>
      ) : null}
    </p>
  );
}

function NewsRow({ item, city, me }: Props & { item: NewsItem }) {
  const link = newsLink(item, city.teams);
  const person = city.people.find(({ id }) => id === item.person_id);
  return (
    <li className="flex gap-3">
      <NewsPicture item={item} city={city} className="size-10" />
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

function NewsSkeleton() {
  return (
    <div role="status" className="grid gap-6">
      <span className="sr-only">Загружаем новости…</span>
      {["a", "b", "c", "d", "e"].map((key) => (
        <div key={key} className="flex items-center gap-3">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="grid flex-1 gap-2">
            <Skeleton className="h-4 w-2/3 rounded-full" />
            <Skeleton className="h-4 w-full rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
