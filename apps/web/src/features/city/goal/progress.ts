import type { Me, Reward } from "../api";
import { plural } from "../statuses";

/** The reward the person saves for. */
export const goalOf = (me: Pick<Me, "goal" | "rewards">): Reward | undefined =>
  me.rewards.find((reward) => reward.key === me.goal);

/** "Ещё 8 линков", or null when there are enough. */
export function missingText(
  reward: Pick<Reward, "price">,
  links: number,
): string | null {
  const missing = reward.price - links;
  return missing > 0
    ? `Ещё ${plural(missing, "линк", "линка", "линков")}`
    : null;
}

/** The request the company has not answered yet, and the last one it has. */
export function requestsOf(requests: Me["requests"]) {
  return {
    waiting: requests.find((request) => request.given_at === null),
    given: requests
      .filter((request) => request.given_at !== null)
      .toSorted((a, b) => (b.given_at ?? "").localeCompare(a.given_at ?? ""))
      .at(0),
  };
}
