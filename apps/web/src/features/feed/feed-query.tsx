"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api/errors";
import { FeedMessage } from "./feed-message";

/** Shows loading and error screens, and the children once the data is ready. */
export function FeedQuery<T>({
  query,
  children,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => React.ReactNode;
}) {
  if (query.data !== undefined) return children(query.data);
  if (query.isPending) return <FeedMessage title="Загрузка…" />;
  return (
    <FeedMessage
      title="Не удалось загрузить видео"
      description={errorMessage(query.error)}
    >
      <Button
        variant="outline"
        className="h-11"
        disabled={query.isFetching}
        onClick={() => query.refetch()}
      >
        Повторить
      </Button>
    </FeedMessage>
  );
}
