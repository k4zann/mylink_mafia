import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { unwrap } from "@/lib/api/errors";
import type { components } from "@/lib/api/schema";

export type Progress = components["schemas"]["ProgressOut"];
export type Summary = components["schemas"]["SummaryOut"];
export type Task = components["schemas"]["GradingTaskOut"];
export type TaskDraft = components["schemas"]["TaskIn"];
/** A task of a person's plan: required for the next grade, or an extra. */
export type PlanTask = TaskDraft & { required: boolean };
export type Ladder = components["schemas"]["LadderOut"];
export type LadderGrade = components["schemas"]["LadderGradeOut"];
export type GradeTask = components["schemas"]["GradeTaskOut"];

export const myGradingQuery = queryOptions({
  queryKey: ["grading", "me"],
  queryFn: () => unwrap(api.GET("/api/grading/me")),
});

export const peopleQuery = queryOptions({
  queryKey: ["grading", "people"],
  queryFn: () => unwrap(api.GET("/api/grading/people")),
});

export const personQuery = (userId: number) =>
  queryOptions({
    queryKey: ["grading", "person", userId],
    queryFn: () =>
      unwrap(
        api.GET("/api/grading/people/{user_id}", {
          params: { path: { user_id: userId } },
        }),
      ),
  });

export const positionsQuery = queryOptions({
  queryKey: ["positions"],
  queryFn: () => unwrap(api.GET("/api/positions")),
  staleTime: Number.POSITIVE_INFINITY,
});

export const ladderQuery = (positionId: number) =>
  queryOptions({
    queryKey: ["grading", "ladder", positionId],
    queryFn: () =>
      unwrap(
        api.GET("/api/grading/ladders/{position_id}", {
          params: { path: { position_id: positionId } },
        }),
      ),
  });

/** Every change reloads all grading data, also after an error: someone else may have acted first. */
function useGradingMutation<Input, Output>(
  mutationFn: (input: Input) => Promise<Output>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["grading"] }),
  });
}

// --- A person's plan ---

export function useSubmitTask(taskId: number) {
  return useGradingMutation((comment: string) =>
    unwrap(
      api.POST("/api/grading/tasks/{task_id}/submit", {
        params: { path: { task_id: taskId } },
        body: { comment },
      }),
    ),
  );
}

export function useApproveTask(taskId: number) {
  return useGradingMutation(() =>
    unwrap(
      api.POST("/api/grading/tasks/{task_id}/approve", {
        params: { path: { task_id: taskId } },
      }),
    ),
  );
}

export function useReturnTask(taskId: number) {
  return useGradingMutation((comment: string) =>
    unwrap(
      api.POST("/api/grading/tasks/{task_id}/return", {
        params: { path: { task_id: taskId } },
        body: { comment },
      }),
    ),
  );
}

export function useEditTask(taskId: number) {
  return useGradingMutation((body: PlanTask) =>
    unwrap(
      api.PUT("/api/grading/tasks/{task_id}", {
        params: { path: { task_id: taskId } },
        body,
      }),
    ),
  );
}

export function useDeleteTask(taskId: number) {
  return useGradingMutation(() =>
    unwrap(
      api.DELETE("/api/grading/tasks/{task_id}", {
        params: { path: { task_id: taskId } },
      }),
    ),
  );
}

export function useAddTask(userId: number) {
  return useGradingMutation((body: PlanTask) =>
    unwrap(
      api.POST("/api/grading/people/{user_id}/tasks", {
        params: { path: { user_id: userId } },
        body,
      }),
    ),
  );
}

export function useConfirmGrade(userId: number) {
  return useGradingMutation(() =>
    unwrap(
      api.POST("/api/grading/people/{user_id}/grade", {
        params: { path: { user_id: userId } },
      }),
    ),
  );
}

export function useSetGrade(userId: number) {
  return useGradingMutation((gradeId: number) =>
    unwrap(
      api.PUT("/api/grading/people/{user_id}/grade", {
        params: { path: { user_id: userId } },
        body: { grade_id: gradeId },
      }),
    ),
  );
}

/** Claude's ideas. They are kept only on the page, never saved. */
export function useDraftTasks(userId: number) {
  return useMutation({
    mutationFn: () =>
      unwrap(
        api.POST("/api/grading/people/{user_id}/drafts", {
          params: { path: { user_id: userId } },
        }),
      ),
  });
}

// --- Ladders ---

export function useAddGrade(positionId: number) {
  return useGradingMutation((name: string) =>
    unwrap(
      api.POST("/api/grading/ladders/{position_id}/grades", {
        params: { path: { position_id: positionId } },
        body: { name },
      }),
    ),
  );
}

export function useRenameGrade(gradeId: number) {
  return useGradingMutation((name: string) =>
    unwrap(
      api.PUT("/api/grading/grades/{grade_id}", {
        params: { path: { grade_id: gradeId } },
        body: { name },
      }),
    ),
  );
}

export function useDeleteGrade(gradeId: number) {
  return useGradingMutation(() =>
    unwrap(
      api.DELETE("/api/grading/grades/{grade_id}", {
        params: { path: { grade_id: gradeId } },
      }),
    ),
  );
}

export function useAddGradeTask(gradeId: number) {
  return useGradingMutation((body: TaskDraft) =>
    unwrap(
      api.POST("/api/grading/grades/{grade_id}/tasks", {
        params: { path: { grade_id: gradeId } },
        body,
      }),
    ),
  );
}

export function useEditGradeTask(taskId: number) {
  return useGradingMutation((body: TaskDraft) =>
    unwrap(
      api.PUT("/api/grading/grade-tasks/{task_id}", {
        params: { path: { task_id: taskId } },
        body,
      }),
    ),
  );
}

export function useDeleteGradeTask(taskId: number) {
  return useGradingMutation(() =>
    unwrap(
      api.DELETE("/api/grading/grade-tasks/{task_id}", {
        params: { path: { task_id: taskId } },
      }),
    ),
  );
}

export function useDraftGradeTasks(gradeId: number) {
  return useMutation({
    mutationFn: () =>
      unwrap(
        api.POST("/api/grading/grades/{grade_id}/drafts", {
          params: { path: { grade_id: gradeId } },
        }),
      ),
  });
}
