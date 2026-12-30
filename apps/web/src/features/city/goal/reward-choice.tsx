import { CheckIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { cityActions, type Me, useCityAction } from "../api";
import { Links } from "../links";
import { RewardPicture } from "./reward-picture";

/** All goals. Pressing one chooses it: links stay, so changing costs nothing. */
export function RewardChoice({
  me,
  onChosen,
}: {
  me: Me;
  onChosen?: () => void;
}) {
  const choose = useCityAction(cityActions.chooseGoal, { quiet: true });
  return (
    <ul className="grid gap-2">
      {me.rewards.map((reward) => {
        const chosen = reward.key === me.goal;
        return (
          <li key={reward.key}>
            <button
              type="button"
              aria-pressed={chosen}
              disabled={choose.isPending}
              onClick={() =>
                chosen
                  ? onChosen?.()
                  : choose.mutate(reward.key, { onSuccess: onChosen })
              }
              className={cn(
                "flex w-full items-center gap-3.5 rounded-3xl bg-muted p-3 text-left transition-colors outline-none hover:bg-[#e1e9f4] focus-visible:ring-3 focus-visible:ring-ring motion-reduce:transition-none",
                chosen && "inset-ring-2 inset-ring-primary",
              )}
            >
              <RewardPicture reward={reward.key} className="size-16" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-semibold">
                    {reward.name}
                    {chosen && (
                      <CheckIcon
                        className="size-4"
                        strokeWidth={3}
                        aria-hidden
                      />
                    )}
                  </span>
                  <Links amount={reward.price} className="text-sm" />
                </span>
                <span className="mt-0.5 block text-sm text-pretty text-muted-foreground">
                  {reward.text}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Said once, where goals are chosen. */
export const WHO_PAYS =
  "За всё платит компания, в приложении платежей нет. Цель можно менять, линки останутся.";
