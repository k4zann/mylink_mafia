"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { errorMessage } from "@/lib/api/errors";

/** Shows loading and error messages, and the children once the data is ready. */
export function StudioQuery<T>({
  query,
  children,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => React.ReactNode;
}) {
  if (query.data !== undefined) return children(query.data);
  if (query.isPending)
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Загрузка…</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>Не удалось загрузить данные</EmptyTitle>
        <EmptyDescription>{errorMessage(query.error)}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button
          variant="outline"
          className="h-11"
          disabled={query.isFetching}
          onClick={() => query.refetch()}
        >
          Повторить
        </Button>
      </EmptyContent>
    </Empty>
  );
}
