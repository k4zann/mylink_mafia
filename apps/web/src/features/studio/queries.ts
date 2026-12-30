import {
  type QueryClient,
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { unwrap } from "@/lib/api/errors";
import type { components } from "@/lib/api/schema";
import { isActive, type Job, type JobDetail, upsertJob } from "./jobs";
import type { Story } from "./story";

const POLL_MS = 2500;

export const jobsQuery = queryOptions({
  queryKey: ["studio", "jobs"],
  queryFn: () => unwrap(api.GET("/api/feed/studio/jobs")),
  refetchInterval: ({ state }) =>
    state.data?.some(isActive) ? POLL_MS : false,
});

export const jobQuery = (id: number) =>
  queryOptions({
    queryKey: ["studio", "job", id],
    queryFn: () =>
      unwrap(
        api.GET("/api/feed/studio/jobs/{job_id}", {
          params: { path: { job_id: id } },
        }),
      ),
    refetchInterval: ({ state }) =>
      state.data && isActive(state.data) ? POLL_MS : false,
  });

function saveJob(queryClient: QueryClient, job: Job) {
  queryClient.setQueryData(
    jobsQuery.queryKey,
    (jobs) => jobs && upsertJob(jobs, job),
  );
  queryClient.setQueryData(
    jobQuery(job.id).queryKey,
    (detail): JobDetail | undefined => detail && { ...detail, ...job },
  );
}

export function useCreateJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: components["schemas"]["JobIn"]) =>
      unwrap(api.POST("/api/feed/studio/jobs", { body })),
    onSuccess: (job) => {
      saveJob(queryClient, job);
      queryClient.invalidateQueries({ queryKey: ["studio"] });
    },
  });
}

/** Saves run one after another, so the last one wins. */
export function useSaveStory(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    scope: { id: `story-${id}` },
    mutationFn: (story: Story) =>
      unwrap(
        api.PUT("/api/feed/studio/jobs/{job_id}/story", {
          params: { path: { job_id: id } },
          body: story,
        }),
      ),
    // An answer that is already on its way has the story from before.
    onMutate: () =>
      queryClient.cancelQueries({ queryKey: jobQuery(id).queryKey }),
    onSuccess: (job) => saveDetail(queryClient, job),
    onError: () =>
      queryClient.invalidateQueries({ queryKey: jobQuery(id).queryKey }),
  });
}

export function useRedraw(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      drawingId,
      description,
    }: {
      drawingId: string;
      description: string | null;
    }) =>
      unwrap(
        api.POST(
          "/api/feed/studio/jobs/{job_id}/drawings/{drawing_id}/redraw",
          {
            params: { path: { job_id: id, drawing_id: drawingId } },
            body: { description },
          },
        ),
      ),
    onSuccess: (job) => saveDetail(queryClient, job),
  });
}

function saveDetail(queryClient: QueryClient, job: JobDetail) {
  queryClient.setQueryData(jobQuery(job.id).queryKey, job);
  saveJob(queryClient, job);
}

const actions = {
  continue: (init: ActionInit) =>
    api.POST("/api/feed/studio/jobs/{job_id}/continue", init),
  publish: (init: ActionInit) =>
    api.POST("/api/feed/studio/jobs/{job_id}/publish", init),
  reject: (init: ActionInit) =>
    api.POST("/api/feed/studio/jobs/{job_id}/reject", init),
  retry: (init: ActionInit) =>
    api.POST("/api/feed/studio/jobs/{job_id}/retry", init),
  regenerate: (init: ActionInit) =>
    api.POST("/api/feed/studio/jobs/{job_id}/regenerate", init),
};
type ActionInit = { params: { path: { job_id: number } } };
export type JobAction = keyof typeof actions;

/** Regenerating returns the new job; the other actions return this one. */
export function useJobAction(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (action: JobAction): Promise<Job> =>
      unwrap(actions[action]({ params: { path: { job_id: id } } })),
    onSuccess: (job, action) => {
      saveJob(queryClient, job);
      if (action === "publish")
        queryClient.invalidateQueries({ queryKey: ["feed"] });
    },
    // Also after an error: it often means that someone else has changed the job.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["studio"] });
    },
  });
}

export const studioVideosQuery = queryOptions({
  queryKey: ["studio", "videos"],
  queryFn: () => unwrap(api.GET("/api/feed/studio/videos")),
});

export type Upload = Omit<components["schemas"]["UploadIn"], "file"> & {
  file: File;
};

export function useUploadVideo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ file, ...fields }: Upload) =>
      unwrap(
        api.POST("/api/feed/studio/videos", {
          // The generated type has no word for a file.
          body: { file: file as unknown as string, ...fields },
          bodySerializer: toFormData,
        }),
      ),
    onSuccess: () => refreshVideos(queryClient),
  });
}

function toFormData(fields: object): FormData {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    if (value !== null && value !== undefined)
      form.set(name, value instanceof File ? value : String(value));
  }
  return form;
}

export function useDeleteVideo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      unwrap(
        api.DELETE("/api/feed/studio/videos/{video_id}", {
          params: { path: { video_id: id } },
        }),
      ),
    onSettled: () => refreshVideos(queryClient),
  });
}

function refreshVideos(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: ["feed"] });
  return queryClient.invalidateQueries({ queryKey: ["studio"] });
}
