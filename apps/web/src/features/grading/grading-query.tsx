"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api/errors";
import { Panel, PILL } from "./look";

/** Shows loading and error messages, and the children once the data is ready. */
export function GradingQuery<T>({
  query,
  children,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => React.ReactNode;
}) {
  if (query.data !== undefined) return children(query.data);
  if (query.isPending)
    return (
      <Panel role="status" className="flex flex-col gap-3">
        <span className="sr-only">Загрузка…</span>
        <Skeleton className="h-5 w-1/3 rounded-full" />
        <Skeleton className="h-4 w-1/2 rounded-full" />
        <Skeleton className="h-4 w-2/5 rounded-full" />
      </Panel>
    );
  return (
    <Panel
      role="alert"
      className="flex flex-col items-center gap-2 py-12 text-center text-balance sm:py-12"
    >
      <h2 className="text-lg font-semibold">Не удалось загрузить данные</h2>
      <p className="max-w-sm text-sm text-muted-foreground">
        {errorMessage(query.error)}
      </p>
      <Button
        className={`mt-3 ${PILL}`}
        disabled={query.isFetching}
        onClick={() => query.refetch()}
      >
        Повторить
      </Button>
    </Panel>
  );
}
