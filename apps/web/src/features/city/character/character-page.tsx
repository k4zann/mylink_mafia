"use client";

import { useState } from "react";
import type { User } from "@/features/auth/session";
import { useCity, useMe } from "../api";
import { CityHeader } from "../city-header";
import { CardSkeleton, GreyPage, LoadError } from "../home/parts";
import { COLUMNS } from "./builder-layout";
import { Creator } from "./creator";
import { Editor } from "./editor";

export function CharacterPage({ user }: { user: User }) {
  return (
    <GreyPage>
      <CityHeader />
      <main className="mx-auto w-full max-w-300 px-3 pt-1 pb-3 sm:px-6 lg:pt-4 lg:pb-6">
        <Content user={user} />
      </main>
    </GreyPage>
  );
}

/** People without a character make one here, the others change theirs. */
function Content({ user }: { user: User }) {
  const city = useCity();
  const me = useMe();
  // The new character is loaded before the city opens. Until then the creator stays.
  const [created, setCreated] = useState(false);

  if (city.data && me.data !== undefined)
    return me.data && !created ? (
      <Editor person={me.data.person} />
    ) : (
      <Creator
        user={user}
        city={city.data}
        onCreated={() => setCreated(true)}
      />
    );
  const failed = [city, me].filter((query) => query.isError);
  if (failed.length > 0)
    return (
      <LoadError
        error={failed[0].error}
        retrying={failed.some((query) => query.isFetching)}
        onRetry={() => failed.forEach((query) => void query.refetch())}
      />
    );
  return (
    <div role="status" className={COLUMNS}>
      <span className="sr-only">Загрузка…</span>
      <CardSkeleton className="h-72 lg:h-140" />
      <CardSkeleton className="h-140" />
    </div>
  );
}
