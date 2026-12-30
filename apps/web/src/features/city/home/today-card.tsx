import { useQuery } from "@tanstack/react-query";
import { BookOpenIcon, SunIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { type City, type Me, newsQuery } from "../api";
import { NewsList } from "../news";
import { formatToday, greeting, readingTime } from "./dates";
import { Panel } from "./parts";

/** The morning digest: the first thing to read on the page. */
export function TodayCard({
  city,
  me,
  name,
  className,
}: {
  city: City;
  me: Me | null;
  name: string;
  className?: string;
}) {
  const seconds = useQuery(newsQuery).data?.seconds;
  return (
    <Panel
      id="today"
      aria-labelledby="today-title"
      className={cn("scroll-mt-20 overflow-hidden p-0 sm:p-0", className)}
    >
      <header className="relative bg-linear-to-r from-[#ffedd2] via-[#fdeee6] to-[#dcebff] px-4 py-4 sm:px-6 sm:py-5">
        <p className="flex items-center gap-2 text-sm font-medium text-[#6b4a1c]">
          <SunIcon className="size-4" aria-hidden />
          {greeting(city.now)}, {name.split(" ")[0]}
        </p>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h2
              id="today-title"
              className="text-2xl font-semibold tracking-tight sm:text-3xl"
            >
              Сегодня
            </h2>
            <p className="text-[#4a5468]">{formatToday(city.now)}</p>
          </div>
          {seconds !== undefined && seconds > 0 && (
            <p className="flex items-center gap-1.5 rounded-full bg-card/80 px-3 py-1.5 text-sm font-medium">
              <BookOpenIcon className="size-4" aria-hidden />
              Читать {readingTime(seconds)}
            </p>
          )}
        </div>
      </header>
      <div className="px-4 py-5 sm:px-6">
        <NewsList city={city} me={me} />
      </div>
    </Panel>
  );
}
