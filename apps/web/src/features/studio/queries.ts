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

const POLL_MS = 3000;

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

const actions = {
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
