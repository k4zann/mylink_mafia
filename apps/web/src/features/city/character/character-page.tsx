"use client";

import { useState } from "react";
import type { User } from "@/features/auth/session";
import { useCity, useMe } from "../api";
import { CityHeader } from "../city-header";
import { CardSkeleton, GreyPage, LoadError } from "../home/parts";
import { Creator } from "./creator";
import { Editor } from "./editor";

/** People without a character make one here, the others change theirs. */
export function CharacterPage({ user }: { user: User }) {
  const city = useCity();
  const me = useMe();
  // The new character is loaded before the city opens. Until then the creator stays.
  const [created, setCreated] = useState(false);

  if (city.data && me.data !== undefined && (!me.data || created))
    return (
      <Creator
        user={user}
        city={city.data}
        onCreated={() => setCreated(true)}
      />
    );
  return (
    <GreyPage>
      <CityHeader />
      <main className="mx-auto w-full max-w-295 px-3 pt-1 pb-24 sm:px-6 lg:pt-4">
        {city.data && me.data ? (
          <Editor me={me.data} city={city.data} />
        ) : (
          <Loading queries={[city, me]} />
        )}
      </main>
    </GreyPage>
  );
}

function Loading({
  queries,
}: {
  queries: {
    isError: boolean;
    error: unknown;
    isFetching: boolean;
    refetch: () => unknown;
  }[];
}) {
  const failed = queries.filter((query) => query.isError);
  if (failed.length > 0)
    return (
      <LoadError
        error={failed[0].error}
        retrying={failed.some((query) => query.isFetching)}
        onRetry={() => failed.forEach((query) => void query.refetch())}
      />
    );
  return (
    <div role="status" className="grid gap-4 lg:grid-cols-2">
      <span className="sr-only">Загрузка…</span>
      <CardSkeleton className="h-72 rounded-[36px] lg:h-140" />
      <CardSkeleton className="h-140 rounded-[36px]" />
    </div>
  );
}
