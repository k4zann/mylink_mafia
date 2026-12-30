import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import { errorMessage, unwrap } from "@/lib/api/errors";
import type { components } from "@/lib/api/schema";

type Schemas = components["schemas"];
export type City = Schemas["CityOut"];
export type Team = Schemas["TeamOut"];
export type TeamDetails = Schemas["TeamDetailsOut"];
export type Person = Schemas["PersonOut"];
export type Me = Schemas["MeOut"];
export type Task = Schemas["TaskOut"];
export type News = Schemas["NewsOut"];
export type NewsDay = Schemas["NewsDayOut"];
export type Reward = Schemas["RewardOut"];
export type RewardRequest = Schemas["RewardRequestOut"];
export type Thanks = Schemas["ThanksOut"];
export type ThanksReason = Schemas["ThanksIn"]["reason"];
export type Admin = Schemas["AdminOut"];
export type Skill = Schemas["SkillOut"];
export type Clothing = Schemas["ClothingOut"];
export type Award = Schemas["AwardOut"];
export type Notification = Schemas["NotificationOut"];
export type Result = Schemas["ResultOut"];
export type DemoAction = Schemas["DemoAction"];
export type Appearance = Schemas["AppearanceIn"];
export type Character = Schemas["CharacterIn"];
export type WorkStatus = Schemas["WorkStatus"];

/** Colleagues change the city too, so it is loaded again while a page is open. */
const REFRESH = 10_000;

export const cityQuery = queryOptions({
  queryKey: ["city", "all"],
  queryFn: () => unwrap(api.GET("/api/city")),
  refetchInterval: REFRESH,
});

/** Null when the user does not live in the city: they can only look around. */
export const meQuery = queryOptions({
  queryKey: ["city", "me"],
  queryFn: () => unwrap(api.GET("/api/city/me")),
  refetchInterval: REFRESH,
});

export const teamQuery = (teamId: number) =>
  queryOptions({
    queryKey: ["city", "team", teamId],
    queryFn: () =>
      unwrap(
        api.GET("/api/city/teams/{team_id}", {
          params: { path: { team_id: teamId } },
        }),
      ),
    refetchInterval: REFRESH,
  });

export const notificationsQuery = queryOptions({
  queryKey: ["city", "notifications"],
  queryFn: () => unwrap(api.GET("/api/city/notifications")),
});

/** "Сегодня": the news of today and the previous workday. */
export const newsQuery = queryOptions({
  queryKey: ["city", "news"],
  queryFn: () => unwrap(api.GET("/api/city/news")),
  refetchInterval: REFRESH,
});

/** Only for admins; the API refuses everyone else. */
export const adminQuery = queryOptions({
  queryKey: ["city", "admin"],
  queryFn: () => unwrap(api.GET("/api/city/admin")),
  refetchInterval: REFRESH,
});

export const useCity = () => useQuery(cityQuery);
export const useMe = () => useQuery(meQuery);

/** Every action a user can take. Use them through `useCityAction`. */
export const cityActions = {
  checkIn: () => unwrap(api.POST("/api/city/check-in")),
  checkOut: () => unwrap(api.POST("/api/city/check-out")),
  completeTask: (taskId: number) =>
    unwrap(
      api.POST("/api/city/tasks/{task_id}/complete", {
        params: { path: { task_id: taskId } },
      }),
    ),
  collectGoal: (goal: Schemas["GoalOut"]["key"]) =>
    unwrap(
      api.POST("/api/city/goals/{goal}/collect", {
        params: { path: { goal } },
      }),
    ),
  vote: (item: string) => unwrap(api.PUT("/api/city/vote", { body: { item } })),
  purchase: (item: string) =>
    unwrap(
      api.POST("/api/city/shop/{item}/buy", { params: { path: { item } } }),
    ),
  helpTeam: (teamId: number) =>
    unwrap(
      api.POST("/api/city/teams/{team_id}/help", {
        params: { path: { team_id: teamId } },
      }),
    ),
  thank: (body: Schemas["ThanksIn"]) =>
    unwrap(api.POST("/api/city/thanks", { body })),
  wish: (body: Schemas["WishIn"]) =>
    unwrap(api.POST("/api/city/wishes", { body })),
  chooseGoal: (reward: string) =>
    unwrap(api.PUT("/api/city/me/goal", { body: { reward } })),
  claimReward: (reward: string) =>
    unwrap(
      api.POST("/api/city/rewards/{reward}/claim", {
        params: { path: { reward } },
      }),
    ),
  completeStep: (stepKey: string) =>
    unwrap(
      api.POST("/api/city/steps/{step_key}/complete", {
        params: { path: { step_key: stepKey } },
      }),
    ),
  collectAward: (awardId: number) =>
    unwrap(
      api.POST("/api/city/awards/{award_id}/collect", {
        params: { path: { award_id: awardId } },
      }),
    ),
  wear: (item: string) =>
    unwrap(api.PUT("/api/city/me/look", { body: { item } })),
  createCharacter: (body: Schemas["CharacterIn"]) =>
    unwrap(api.POST("/api/city/me", { body })),
  changeAppearance: (body: Schemas["AppearanceIn"]) =>
    unwrap(api.PUT("/api/city/me/appearance", { body })),
  shareStatus: (shares: boolean) =>
    unwrap(
      api.PUT("/api/city/me/sharing", { body: { shares_status: shares } }),
    ),
  readNotifications: () => unwrap(api.POST("/api/city/notifications/read")),
  setTeam: ({ personId, teamId }: { personId: number; teamId: number }) =>
    unwrap(
      api.PUT("/api/city/admin/people/{person_id}/team", {
        params: { path: { person_id: personId } },
        body: { team_id: teamId },
      }),
    ),
  giveReward: (requestId: number) =>
    unwrap(
      api.POST("/api/city/admin/requests/{request_id}/give", {
        params: { path: { request_id: requestId } },
      }),
    ),
  nameEmployeeOfMonth: (body: Schemas["EmployeeOfMonthIn"]) =>
    unwrap(api.PUT("/api/city/admin/employee-of-month", { body })),
  addNews: (body: Schemas["NewsIn"]) =>
    unwrap(api.POST("/api/city/admin/news", { body })),
  demo: ({ action, teamId }: { action: DemoAction; teamId?: number }) =>
    unwrap(
      api.POST("/api/city/demo/{action}", {
        params: { path: { action } },
        body: teamId === undefined ? null : { team_id: teamId },
      }),
    ),
};

/**
 * Runs an action, loads the city again and shows the server's message.
 * `quiet` is for actions whose result is already visible where the user looks.
 */
export function useCityAction<Input>(
  action: (input: Input) => Promise<Result>,
  { quiet = false }: { quiet?: boolean } = {},
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: ({ message, detail }) => {
      if (!quiet) toast.success(message, { description: detail });
    },
    onError: (error) => toast.error(errorMessage(error)),
    // Also after an error: it often means that the page was out of date.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["city"] }),
  });
}
