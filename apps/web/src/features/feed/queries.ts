import {
  type QueryClient,
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { unwrap } from "@/lib/api/errors";
import type { components, operations } from "@/lib/api/schema";

export type Video = components["schemas"]["VideoOut"];
export type LearningFilters = NonNullable<
  operations["listLearning"]["parameters"]["query"]
>;

export const funQuery = queryOptions({
  queryKey: ["feed", "fun"],
  queryFn: () => unwrap(api.GET("/api/feed/fun")),
  staleTime: 60_000,
});

export const learningQuery = (filters: LearningFilters) =>
  queryOptions({
    queryKey: ["feed", "learning", filters],
    queryFn: () =>
      unwrap(api.GET("/api/feed/learning", { params: { query: filters } })),
    // Watching changes the order, so the list is loaded once per visit: it must not
    // move under the viewer, and the next visit must start with unwatched videos.
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  });

export const videoQuery = (id: number) =>
  queryOptions({
    queryKey: ["feed", "video", id],
    queryFn: () =>
      unwrap(
        api.GET("/api/feed/videos/{video_id}", {
          params: { path: { video_id: id } },
        }),
      ),
  });

export const topicsQuery = queryOptions({
  queryKey: ["feed", "topics"],
  queryFn: () => unwrap(api.GET("/api/feed/topics")),
});

export const positionsQuery = queryOptions({
  queryKey: ["positions"],
  queryFn: () => unwrap(api.GET("/api/positions")),
});

function setWatched(queryClient: QueryClient, id: number) {
  const update = (video: Video) =>
    video.id === id ? { ...video, watched: true } : video;
  queryClient.setQueriesData<Video | Video[] | string[]>(
    {
      predicate: ({ queryKey: [scope, name] }) =>
        scope === "feed" && name !== "topics",
    },
    (data) => {
      if (!data) return data;
      return Array.isArray(data)
        ? (data as Video[]).map(update)
        : update(data as Video);
    },
  );
}

export function useMarkWatched() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      unwrap(
        api.PUT("/api/feed/videos/{video_id}/view", {
          params: { path: { video_id: id } },
        }),
      ),
    onSuccess: (_, id) => setWatched(queryClient, id),
  });
}
